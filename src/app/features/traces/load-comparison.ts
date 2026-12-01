import {
  diffSpans,
  pickComparisonPair,
  summarizeTraces,
  type ComparisonPair,
  type SpanDiff,
  type TelemetryRepository,
  type Trace,
} from '../../telemetry/domain';

/** At most this many traces of the operation are considered when looking for the counterpart. */
export const MAX_CANDIDATES = 1000;

/** What the compare screen shows. `pair` is null when the operation has no other trace. */
export interface Comparison {
  current: Trace;
  pair: ComparisonPair | null;
  diffs: SpanDiff[];
}

/**
 * RF-06: loads `traceId`, finds a trace of the same operation to compare it with (in the
 * last 24 h) and pairs their spans. Returns null when the trace does not exist.
 */
export async function loadComparison(telemetry: TelemetryRepository, traceId: string): Promise<Comparison | null> {
  const currentSpans = await telemetry.getSpansFromTrace(traceId);
  const [current] = summarizeTraces(currentSpans);
  if (current === undefined) {
    return null;
  }

  const candidates = await telemetry.getTraces(
    { serviceName: current.rootService, operation: current.rootName, range: '24h' },
    { limit: MAX_CANDIDATES, offset: 0 },
  );
  const pair = pickComparisonPair(current, candidates.data);
  if (pair === null) {
    return { current, pair: null, diffs: [] };
  }

  const otherId = pair.slow.traceId === traceId ? pair.fast.traceId : pair.slow.traceId;
  const otherSpans = await telemetry.getSpansFromTrace(otherId);
  const [slowSpans, fastSpans] =
    pair.slow.traceId === traceId ? [currentSpans, otherSpans] : [otherSpans, currentSpans];

  return { current, pair, diffs: diffSpans(slowSpans, fastSpans) };
}
