import type { Trace } from '../entities/trace';

/** Two traces of the same operation: the one that took longer and the one that took less. */
export interface ComparisonPair {
  slow: Trace;
  fast: Trace;
}

/**
 * RF-06: picks the trace to compare `current` against, among traces of the same operation
 * (same root service and root name).
 * - If `current` is slow (its duration is at or above the median of the operation), it is
 *   compared with the fastest other trace.
 * - If it is fast (below the median), it is compared with the slowest other trace.
 * Returns null when no other trace of the same operation exists.
 *   durations 10, 20, 90 ms, current = 90 → median 20, 90 ≥ 20 → { slow: 90, fast: 10 }
 *   durations 10, 20, 90 ms, current = 10 → 10 < 20             → { slow: 90, fast: 10 }
 */
export function pickComparisonPair(current: Trace, candidates: Trace[]): ComparisonPair | null {
  const others = candidates.filter(
    (trace) =>
      trace.traceId !== current.traceId &&
      trace.rootService === current.rootService &&
      trace.rootName === current.rootName,
  );
  if (others.length === 0) {
    return null;
  }

  // Ascending by duration; ties by id so the same data always gives the same pair.
  const byDuration = [...others].sort((a, b) => a.durationNs - b.durationNs || a.traceId.localeCompare(b.traceId));
  const all = [...others, current].map((trace) => trace.durationNs).sort((a, b) => a - b);
  const median = all[Math.floor(all.length / 2)];

  if (current.durationNs >= median) {
    return { slow: current, fast: byDuration[0] };
  }
  return { slow: byDuration[byDuration.length - 1], fast: current };
}
