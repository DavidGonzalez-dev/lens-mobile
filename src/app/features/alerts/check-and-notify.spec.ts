import { describe, expect, it } from 'vitest';

import type { Notice, Notifier } from '../../core/notifications/notifier';
import {
  Aggregate,
  AlertStatus,
  type AlertRule,
  type RedPoint,
  type TelemetryRepository,
} from '../../telemetry/domain';
import { InMemoryAlertRepository } from '../../telemetry/infrastructure/in-memory/in-memory-alert-repository';

import { checkAndNotify } from './check-and-notify';

const NOW = 10 * 60_000;

const RULE: AlertRule = {
  id: 'r1',
  name: 'Payment errors',
  service: 'payment',
  aggregate: Aggregate.ERROR_RATE,
  threshold: 0.1,
  windowMin: 5,
  enabled: true,
  status: AlertStatus.OK,
  updatedAtMs: 0,
};

/** Every minute of the window with `errorCount` errors out of 10 requests. */
function telemetryWithErrors(errorCount: number): TelemetryRepository {
  const points: RedPoint[] = [5, 4, 3, 2, 1].map((ago) => ({
    service: 'payment',
    name: 'charge card',
    minuteMs: NOW - ago * 60_000,
    requestCount: 10,
    errorCount,
    p50Ns: 0,
    p90Ns: 0,
    p99Ns: 0,
  }));
  return {
    getServiceRed: async () => [],
    getRedSeries: async () => points,
    getTraces: async () => ({ data: [], hasMore: false }),
    getSpansFromTrace: async () => [],
  };
}

/** Remembers every notice instead of showing it. */
class FakeNotifier implements Notifier {
  readonly shown: Notice[] = [];
  async show(notices: Notice[]): Promise<void> {
    this.shown.push(...notices);
  }
  onTap(): void {}
}

describe('checkAndNotify', () => {
  it('notifies a rule the first time it fires', async () => {
    const notifier = new FakeNotifier();

    await checkAndNotify(new InMemoryAlertRepository([RULE]), telemetryWithErrors(5), notifier, NOW);

    expect(notifier.shown.map((notice) => notice.title)).toEqual(['Payment errors is firing']);
    expect(notifier.shown[0].extra).toEqual({ service: 'payment' });
  });

  it('does not notify again while the rule keeps firing', async () => {
    const alerts = new InMemoryAlertRepository([RULE]);
    const notifier = new FakeNotifier();

    await checkAndNotify(alerts, telemetryWithErrors(5), notifier, NOW);
    await checkAndNotify(alerts, telemetryWithErrors(5), notifier, NOW);

    expect(notifier.shown).toHaveLength(1);
  });

  it('stays quiet for a healthy service', async () => {
    const notifier = new FakeNotifier();

    await checkAndNotify(new InMemoryAlertRepository([RULE]), telemetryWithErrors(0), notifier, NOW);

    expect(notifier.shown).toEqual([]);
  });
});
