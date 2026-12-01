import { describe, expect, it } from 'vitest';

import type { Trace } from '../entities/trace';

import { pickComparisonPair } from './pick-comparison-pair';

function makeTrace(traceId: string, durationMs: number, overrides: Partial<Trace> = {}): Trace {
  return {
    traceId,
    rootService: 'checkout',
    rootName: 'POST /orders',
    startMs: 0,
    durationNs: durationMs * 1_000_000,
    spanCount: 1,
    hasError: false,
    ...overrides,
  };
}

describe('pickComparisonPair', () => {
  const fast = makeTrace('fast', 10);
  const middle = makeTrace('middle', 20);
  const slow = makeTrace('slow', 90);

  it('returns null when no other trace of the operation exists', () => {
    expect(pickComparisonPair(slow, [slow])).toBeNull();
  });

  it('compares a slow trace with the fastest one', () => {
    expect(pickComparisonPair(slow, [fast, middle, slow])).toEqual({ slow, fast });
  });

  it('compares a fast trace with the slowest one', () => {
    expect(pickComparisonPair(fast, [fast, middle, slow])).toEqual({ slow, fast });
  });

  it('treats a trace at the median as slow', () => {
    expect(pickComparisonPair(middle, [fast, middle, slow])).toEqual({ slow: middle, fast });
  });

  it('ignores traces of other operations or other services', () => {
    const otherName = makeTrace('other-name', 1, { rootName: 'GET /orders' });
    const otherService = makeTrace('other-service', 1, { rootService: 'payment' });

    expect(pickComparisonPair(slow, [otherName, otherService, middle])).toEqual({ slow, fast: middle });
  });

  it('breaks duration ties by trace id', () => {
    const b = makeTrace('b', 10);
    const a = makeTrace('a', 10);

    expect(pickComparisonPair(slow, [b, a])?.fast.traceId).toBe('a');
  });
});
