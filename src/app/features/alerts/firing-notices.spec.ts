import { describe, expect, it } from 'vitest';

import { Aggregate, AlertStatus, type AlertRule } from '../../telemetry/domain';

import type { EvaluatedRule } from './evaluate-alert-rules';
import { firingNotices, noticeId } from './firing-notices';

const RULE: AlertRule = {
  id: 'r1',
  name: 'Payment errors',
  service: 'payment',
  aggregate: Aggregate.ERROR_RATE,
  threshold: 0.1,
  windowMin: 5,
  enabled: true,
  status: AlertStatus.FIRING,
  updatedAtMs: 0,
};

function evaluated(fromStatus: AlertStatus | null, toStatus: AlertStatus): EvaluatedRule {
  return {
    rule: { ...RULE, status: toStatus },
    value: 0.4,
    transition: fromStatus === null ? null : { id: 'r1@0', ruleId: 'r1', fromStatus, toStatus, value: 0.4, tsMs: 0 },
  };
}

describe('firingNotices', () => {
  it('notifies a rule that just started firing', () => {
    expect(firingNotices([evaluated(AlertStatus.OK, AlertStatus.FIRING)])).toEqual([
      {
        id: noticeId('r1'),
        title: 'Payment errors is firing',
        body: 'payment: 40.0 % (threshold 10.0 %)',
        extra: { service: 'payment' },
      },
    ]);
  });

  it('stays quiet for a rule that keeps firing or resolves', () => {
    const notices = firingNotices([
      evaluated(null, AlertStatus.FIRING),
      evaluated(AlertStatus.FIRING, AlertStatus.OK),
      evaluated(null, AlertStatus.OK),
    ]);

    expect(notices).toEqual([]);
  });
});

describe('noticeId', () => {
  it('gives the same rule the same id', () => {
    expect(noticeId('4f1c-uuid')).toBe(noticeId('4f1c-uuid'));
  });

  it('fits a positive 32-bit integer even for long ids', () => {
    const id = noticeId('0b6c2f9e-7d1a-4c8e-9f3b-2a5d6e7f8a9b');

    expect(Number.isInteger(id)).toBe(true);
    expect(id).toBeGreaterThanOrEqual(0);
    expect(id).toBeLessThan(2 ** 31);
  });
});
