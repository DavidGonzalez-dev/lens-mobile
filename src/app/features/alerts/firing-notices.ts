import type { Notice } from '../../core/notifications/notifier';
import { AlertStatus } from '../../telemetry/domain';

import { formatAlertValue } from './alert-rule-form';
import type { EvaluatedRule } from './evaluate-alert-rules';

/**
 * RF-08: one notice per rule that has just gone from OK to FIRING. Rules that keep firing,
 * resolve or did not change produce nothing, so the user is told once per incident.
 *   payment error rate 40 % over 10 % → "Payment errors is firing" / "payment: 40.0 % (threshold 10.0 %)"
 */
export function firingNotices(evaluated: EvaluatedRule[]): Notice[] {
  return evaluated
    .filter(({ transition }) => transition?.toStatus === AlertStatus.FIRING)
    .map(({ rule, value }) => ({
      id: noticeId(rule.id),
      title: `${rule.name} is firing`,
      body: `${rule.service}: ${formatAlertValue(rule.aggregate, value)} (threshold ${formatAlertValue(rule.aggregate, rule.threshold)})`,
      extra: { service: rule.service },
    }));
}

/**
 * Same rule → same 32-bit positive id, so a new notice of a rule replaces the old one
 * instead of piling up. Rule ids are UUIDs, which do not fit Android's int ids.
 */
export function noticeId(ruleId: string): number {
  let hash = 0;
  for (const char of ruleId) {
    hash = (hash * 31 + char.charCodeAt(0)) | 0;
  }
  return Math.abs(hash) % 2_147_483_647;
}
