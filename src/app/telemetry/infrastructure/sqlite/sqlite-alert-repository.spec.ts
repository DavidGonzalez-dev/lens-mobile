import { describe, expect, it } from 'vitest';

import { DEFAULT_ALERT_RULES } from '../demo/default-alert-rules';
import { describeAlertRepositoryContract } from '../testing/alert-repository.contract';
import { NodeSqlDatabase } from '../testing/node-sql-database';

import { SqliteAlertRepository } from './sqlite-alert-repository';

describeAlertRepositoryContract(
  'SqliteAlertRepository',
  (initialRules) => new SqliteAlertRepository(async () => new NodeSqlDatabase(), initialRules),
);

describe('SqliteAlertRepository persistence', () => {
  /** Two repositories over the same database file = closing and opening the app again. */
  function reopenable() {
    const db = new NodeSqlDatabase();
    return () => new SqliteAlertRepository(async () => db, DEFAULT_ALERT_RULES);
  }

  it('keeps rules and history after the app is opened again', async () => {
    const open = reopenable();
    const first = open();
    const [rule] = await first.getAlertRules();
    await first.updateAlertRule({ ...rule, threshold: 0.42 });
    await first.addAlertTransition({
      id: 't1',
      ruleId: rule.id,
      fromStatus: rule.status,
      toStatus: rule.status,
      value: 1,
      tsMs: 5,
    });

    const second = open();

    expect((await second.getAlertRules()).find((r) => r.id === rule.id)?.threshold).toBe(0.42);
    expect((await second.getAlertHistory()).map((t) => t.id)).toEqual(['t1']);
  });

  it('seeds the default rules only once, so deleted rules stay deleted', async () => {
    const open = reopenable();
    const first = open();
    await first.deleteAlertRule(DEFAULT_ALERT_RULES[0].id);

    const second = open();

    expect(await second.getAlertRules()).toHaveLength(DEFAULT_ALERT_RULES.length - 1);
  });

  it('stores enabled as 0/1 and reads it back as a boolean', async () => {
    const db = new NodeSqlDatabase();
    const repository = new SqliteAlertRepository(async () => db, [{ ...DEFAULT_ALERT_RULES[0], enabled: false }]);

    const [rule] = await repository.getAlertRules();

    expect(rule.enabled).toBe(false);
    expect(db.raw.prepare('SELECT enabled FROM alert_rules').get()).toEqual(expect.objectContaining({ enabled: 0 }));
  });

  it('tries to open the database again after a failed attempt', async () => {
    let attempts = 0;
    const repository = new SqliteAlertRepository(async () => {
      attempts++;
      if (attempts === 1) {
        throw new Error('database locked');
      }
      return new NodeSqlDatabase();
    }, DEFAULT_ALERT_RULES);

    await expect(repository.getAlertRules()).rejects.toThrow('database locked');
    expect(await repository.getAlertRules()).toHaveLength(DEFAULT_ALERT_RULES.length);
  });
});
