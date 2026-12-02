import type { Aggregate, AlertRepository, AlertRule, AlertStatus, AlertTransition } from '../../domain';

import { insertRule, prepareSchema } from './schema';
import type { SqlDatabase } from './sql-database';

/** A row of `alert_rules`, columns in snake_case as stored. */
interface RuleRow {
  id: string;
  name: string;
  service: string;
  aggregate: string;
  threshold: number;
  window_min: number;
  enabled: number;
  state: string;
  updated_at: number;
}

/** A row of `alert_transitions`. */
interface TransitionRow {
  id: string;
  rule_id: string;
  from_status: string;
  to_status: string;
  value: number;
  ts: number;
}

/**
 * Answers the alert contract from SQLite, so rules and history survive closing the app
 * (RF-07, RF-09). Used on the phone; the browser keeps the in-memory repository.
 * Every method waits for the database to be open and the schema ready.
 */
export class SqliteAlertRepository implements AlertRepository {
  private opening: Promise<SqlDatabase> | null = null;
  private readonly seed: AlertRule[];

  /** `seedRules` are inserted only the first time the database is created. */
  constructor(
    private readonly open: () => Promise<SqlDatabase>,
    seedRules: AlertRule[] = [],
  ) {
    this.seed = seedRules.map((rule) => ({ ...rule }));
  }

  /**
   * Opens the database and prepares the schema on first use, then reuses it. If opening
   * fails, the next call tries again (the screens' Retry button).
   */
  private database(): Promise<SqlDatabase> {
    this.opening ??= this.open().then(
      async (db) => {
        await prepareSchema(db, this.seed);
        return db;
      },
      (error: unknown) => {
        this.opening = null;
        throw error;
      },
    );
    return this.opening;
  }

  /** All rules, or only the ones of `service` when given. Sorted by name. */
  async getAlertRules(service?: string): Promise<AlertRule[]> {
    const db = await this.database();
    const rows =
      service === undefined
        ? await db.query<RuleRow>('SELECT * FROM alert_rules')
        : await db.query<RuleRow>('SELECT * FROM alert_rules WHERE service = ?', [service]);
    // Sorted here, not with ORDER BY, so names compare exactly like the in-memory repository.
    return rows.map(toRule).sort((a, b) => a.name.localeCompare(b.name));
  }

  /** Throws if a rule with the same id already exists (primary key). */
  async createAlertRule(rule: AlertRule): Promise<void> {
    await insertRule(await this.database(), rule);
  }

  /** Replaces the stored rule. Throws if no rule has that id. */
  async updateAlertRule(rule: AlertRule): Promise<void> {
    const db = await this.database();
    const { changes } = await db.run(
      `UPDATE alert_rules
       SET name = ?, service = ?, aggregate = ?, threshold = ?, window_min = ?, enabled = ?, state = ?, updated_at = ?
       WHERE id = ?`,
      [
        rule.name,
        rule.service,
        rule.aggregate,
        rule.threshold,
        rule.windowMin,
        rule.enabled ? 1 : 0,
        rule.status,
        rule.updatedAtMs,
        rule.id,
      ],
    );
    if (changes === 0) {
      throw new Error(`Alert rule ${rule.id} does not exist`);
    }
  }

  /** Removes the rule. Deleting an id that does not exist does nothing. History is kept. */
  async deleteAlertRule(id: string): Promise<void> {
    await (await this.database()).run('DELETE FROM alert_rules WHERE id = ?', [id]);
  }

  async addAlertTransition(transition: AlertTransition): Promise<void> {
    await (
      await this.database()
    ).run(`INSERT INTO alert_transitions (id, rule_id, from_status, to_status, value, ts) VALUES (?, ?, ?, ?, ?, ?)`, [
      transition.id,
      transition.ruleId,
      transition.fromStatus,
      transition.toStatus,
      transition.value,
      transition.tsMs,
    ]);
  }

  /** Every transition, newest first. */
  async getAlertHistory(): Promise<AlertTransition[]> {
    const rows = await (await this.database()).query<TransitionRow>('SELECT * FROM alert_transitions ORDER BY ts DESC');
    return rows.map(toTransition);
  }
}

function toRule(row: RuleRow): AlertRule {
  return {
    id: row.id,
    name: row.name,
    service: row.service,
    aggregate: row.aggregate as Aggregate,
    threshold: row.threshold,
    windowMin: row.window_min,
    enabled: row.enabled === 1,
    status: row.state as AlertStatus,
    updatedAtMs: row.updated_at,
  };
}

function toTransition(row: TransitionRow): AlertTransition {
  return {
    id: row.id,
    ruleId: row.rule_id,
    fromStatus: row.from_status as AlertStatus,
    toStatus: row.to_status as AlertStatus,
    value: row.value,
    tsMs: row.ts,
  };
}
