import { describe, expect, it } from 'vitest';

import { SpanKind, SpanStatusCode, type Span } from '../entities/span';

import { diffSpans } from './diff-spans';

const MS = 1_000_000;

function makeSpan(name: string, startMs: number, durationMs: number, service = 'checkout'): Span {
  return {
    traceId: 't',
    spanId: `${name}-${startMs}`,
    parentSpanId: null,
    service,
    name,
    kind: SpanKind.INTERNAL,
    startMs,
    durationNs: durationMs * MS,
    statusCode: SpanStatusCode.OK,
    statusMessage: null,
    attributes: {},
    events: [],
  };
}

describe('diffSpans', () => {
  it('returns nothing for two empty traces', () => {
    expect(diffSpans([], [])).toEqual([]);
  });

  it('pairs spans by service and name and puts the biggest difference first', () => {
    const slow = [makeSpan('root', 0, 100), makeSpan('db.query', 5, 80)];
    const fast = [makeSpan('root', 0, 30), makeSpan('db.query', 5, 10)];

    expect(diffSpans(slow, fast)).toEqual([
      { service: 'checkout', name: 'db.query', slowNs: 80 * MS, fastNs: 10 * MS, deltaNs: 70 * MS },
      { service: 'checkout', name: 'root', slowNs: 100 * MS, fastNs: 30 * MS, deltaNs: 70 * MS },
    ]);
  });

  it('keeps spans of the same name in different services apart', () => {
    const slow = [makeSpan('GET', 0, 50, 'payment')];
    const fast = [makeSpan('GET', 0, 10, 'inventory')];

    expect(diffSpans(slow, fast)).toEqual([
      { service: 'payment', name: 'GET', slowNs: 50 * MS, fastNs: null, deltaNs: 50 * MS },
      { service: 'inventory', name: 'GET', slowNs: null, fastNs: 10 * MS, deltaNs: -10 * MS },
    ]);
  });

  it('pairs repeated spans in start order and leaves the extra ones unmatched', () => {
    const slow = [makeSpan('db.query', 20, 30), makeSpan('db.query', 0, 25), makeSpan('db.query', 40, 30)];
    const fast = [makeSpan('db.query', 0, 10)];

    expect(diffSpans(slow, fast).map((d) => [d.slowNs, d.fastNs])).toEqual([
      [30 * MS, null],
      [30 * MS, null],
      [25 * MS, 10 * MS],
    ]);
  });

  it('shows a span only the fast trace has with a negative difference', () => {
    const fast = [makeSpan('cache.get', 0, 2)];

    expect(diffSpans([], fast)).toEqual([
      { service: 'checkout', name: 'cache.get', slowNs: null, fastNs: 2 * MS, deltaNs: -2 * MS },
    ]);
  });
});
