/**
 * A unique id for a rule created by the user. Not `crypto.randomUUID()`: browsers expose it
 * only in secure contexts (https or localhost), and live reload on a device serves the app
 * over plain http from the computer's IP, where it is undefined.
 * `getRandomValues` works in every context.
 */
export function newRuleId(nowMs: number = Date.now()): string {
  const random = Array.from(crypto.getRandomValues(new Uint8Array(8)), (byte) =>
    byte.toString(16).padStart(2, '0'),
  ).join('');
  return `rule-${nowMs.toString(36)}-${random}`;
}
