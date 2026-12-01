import { describe, expect, it } from 'vitest';

import { SpanKind, SpanStatusCode, type Span } from '../../telemetry/domain';
import { InMemoryTelemetryRepository } from '../../telemetry/infrastructure/in-memory/in-memory-telemetry-repository';

import { loadComparison } from './load-comparison';

const MS = 1_000_000;
const NOW = 60 * 60_000;

/** A trace with a root `POST /orders` and one `db.query` child. */
function makeTrace(traceId: string, rootMs: number, dbMs: number, rootName = 'POST /orders'): Span[] {
  const base = {
    traceId,
    service: 'checkout',
    kind: SpanKind.SERVER,
    startMs: NOW - 60_000,
    statusCode: SpanStatusCode.OK,
    statusMessage: null,
    attributes: {},
    events: [],
  };
  return [
    { ...base, spanId: `${traceId}-root`, parentSpanId: null, name: rootName, durationNs: rootMs * MS },
    { ...base, spanId: `${traceId}-db`, parentSpanId: `${traceId}-root`, name: 'db.query', durationNs: dbMs * MS },
  ];
}

function repositoryWith(...traces: Span[][]) {
  return new InMemoryTelemetryRepository(traces.flat(), NOW);
}

describe('loadComparison', () => {
  it('returns null for a trace that does not exist', async () => {
    expect(await loadComparison(repositoryWith(), 'missing')).toBeNull();
  });

  it('returns no pair when the operation has a single trace', async () => {
    const telemetry = repositoryWith(makeTrace('a', 100, 80), makeTrace('b', 10, 5, 'GET /orders'));

    const result = await loadComparison(telemetry, 'a');

    expect(result?.current.traceId).toBe('a');
    expect(result?.pair).toBeNull();
    expect(result?.diffs).toEqual([]);
  });

  it('compares a slow trace with the fastest one, slow spans on the slow side', async () => {
    const telemetry = repositoryWith(makeTrace('slow', 100, 80), makeTrace('mid', 50, 30), makeTrace('fast', 20, 5));

    const result = await loadComparison(telemetry, 'slow');

    expect(result?.pair?.slow.traceId).toBe('slow');
    expect(result?.pair?.fast.traceId).toBe('fast');
    expect(result?.diffs[0]).toMatchObject({ name: 'POST /orders', slowNs: 100 * MS, fastNs: 20 * MS });
  });

  it('puts the current trace on the fast side when it is the fast one', async () => {
    const telemetry = repositoryWith(makeTrace('slow', 100, 80), makeTrace('mid', 50, 30), makeTrace('fast', 20, 5));

    const result = await loadComparison(telemetry, 'fast');

    expect(result?.pair?.slow.traceId).toBe('slow');
    expect(result?.diffs.find((d) => d.name === 'db.query')).toMatchObject({ slowNs: 80 * MS, fastNs: 5 * MS });
  });
});
