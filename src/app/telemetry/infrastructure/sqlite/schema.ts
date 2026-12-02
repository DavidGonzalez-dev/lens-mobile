import type { AlertRule } from '../../domain';

import type { SqlDatabase } from './sql-database';

/**
 * Tables for RF-07 and RF-09, following the data model of the design document.
 * `IF NOT EXISTS` makes it safe to run on every launch.
 */
const CREATE_TABLES = `
  CREATE TABLE IF NOT EXISTS alert_rules (
    id          TEXT PRIMARY KEY NOT NULL,
    name        TEXT NOT NULL,
    service     TEXT NOT NULL,
    aggregate   TEXT NOT NULL,
    threshold   REAL NOT NULL,
    window_min  INTEGER NOT NULL,
    enabled     INTEGER NOT NULL,
    state       TEXT NOT NULL,
    updated_at  INTEGER NOT NULL
  );
  CREATE TABLE IF NOT EXISTS alert_transitions (
    id           TEXT PRIMARY KEY NOT NULL,
    rule_id      TEXT NOT NULL,
    from_status  TEXT NOT NULL,
    to_status    TEXT NOT NULL,
    value        REAL NOT NULL,
    ts           INTEGER NOT NULL
  );
  CREATE INDEX IF NOT EXISTS idx_alert_transitions_ts ON alert_transitions (ts);
  CREATE TABLE IF NOT EXISTS meta (
    key    TEXT PRIMARY KEY NOT NULL,
    value  TEXT NOT NULL
  );
`;

/**
 * Creates the tables and, only the very first time, inserts the default rules. A `meta` row
 * remembers the seeding, so rules the user deleted do not come back on the next launch.
 */
export async function prepareSchema(db: SqlDatabase, seedRules: AlertRule[]): Promise<void> {
  await db.execute(CREATE_TABLES);

  const seeded = await db.query<{ value: string }>(`SELECT value FROM meta WHERE key = 'seeded'`);
  if (seeded.length > 0) {
    return;
  }
  for (const rule of seedRules) {
    await insertRule(db, rule);
  }
  await db.run(`INSERT INTO meta (key, value) VALUES ('seeded', '1')`);
}

export async function insertRule(db: SqlDatabase, rule: AlertRule): Promise<void> {
  await db.run(
    `INSERT INTO alert_rules (id, name, service, aggregate, threshold, window_min, enabled, state, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      rule.id,
      rule.name,
      rule.service,
      rule.aggregate,
      rule.threshold,
      rule.windowMin,
      rule.enabled ? 1 : 0,
      rule.status,
      rule.updatedAtMs,
    ],
  );
}
