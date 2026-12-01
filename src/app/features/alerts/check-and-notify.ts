import type { Notifier } from '../../core/notifications/notifier';
import type { AlertRepository, TelemetryRepository } from '../../telemetry/domain';

import { evaluateAlertRules, type EvaluatedRule } from './evaluate-alert-rules';
import { firingNotices } from './firing-notices';

/** RF-08: evaluates every rule and notifies the ones that just started firing. */
export async function checkAndNotify(
  alerts: AlertRepository,
  telemetry: TelemetryRepository,
  notifier: Notifier,
  nowMs: number,
): Promise<EvaluatedRule[]> {
  const evaluated = await evaluateAlertRules(alerts, telemetry, nowMs);
  await notifier.show(firingNotices(evaluated));
  return evaluated;
}
