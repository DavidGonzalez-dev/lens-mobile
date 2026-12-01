import type { Span } from '../entities/span';

/** One span of the slow trace next to its match in the fast trace. */
export interface SpanDiff {
  service: string;
  name: string;
  /** null when the span only exists in the fast trace. */
  slowNs: number | null;
  /** null when the span only exists in the slow trace. */
  fastNs: number | null;
  /** slow − fast; a missing side counts as 0. Positive = the slow trace spent more time here. */
  deltaNs: number;
}

/**
 * RF-06: pairs the spans of two traces of the same operation and returns the duration
 * difference of each pair, biggest difference first.
 * Spans are matched by service + name. When a name repeats (an N+1 query runs the same
 * SELECT many times), the 1st occurrence (by start time) pairs with the 1st, the 2nd with
 * the 2nd, and the extra ones are left without a match.
 *   slow: [db.query 30 ms, db.query 30 ms]   fast: [db.query 10 ms]
 *   → [{ db.query, slow 30, fast 10, Δ 20 }, { db.query, slow 30, fast null, Δ 30 }] sorted → Δ 30 first
 */
export function diffSpans(slow: Span[], fast: Span[]): SpanDiff[] {
  const slowGroups = groupByKey(slow);
  const fastGroups = groupByKey(fast);
  const keys = new Set([...slowGroups.keys(), ...fastGroups.keys()]);

  const diffs: SpanDiff[] = [];
  for (const key of keys) {
    const slowSpans = slowGroups.get(key) ?? [];
    const fastSpans = fastGroups.get(key) ?? [];
    const sample = slowSpans[0] ?? fastSpans[0];

    for (let i = 0; i < Math.max(slowSpans.length, fastSpans.length); i++) {
      const slowNs = slowSpans[i]?.durationNs ?? null;
      const fastNs = fastSpans[i]?.durationNs ?? null;
      diffs.push({
        service: sample.service,
        name: sample.name,
        slowNs,
        fastNs,
        deltaNs: (slowNs ?? 0) - (fastNs ?? 0),
      });
    }
  }

  return diffs.sort(
    (a, b) => b.deltaNs - a.deltaNs || a.service.localeCompare(b.service) || a.name.localeCompare(b.name),
  );
}

/** service + name → spans with that key, earliest first. */
function groupByKey(spans: Span[]): Map<string, Span[]> {
  const groups = new Map<string, Span[]>();
  for (const span of spans) {
    const key = `${span.service}\u0000${span.name}`;
    groups.set(key, [...(groups.get(key) ?? []), span]);
  }
  for (const list of groups.values()) {
    list.sort((a, b) => a.startMs - b.startMs || a.spanId.localeCompare(b.spanId));
  }
  return groups;
}
