import { Capacitor } from '@capacitor/core';

import type { AlertRepository, TelemetryRepository } from '../domain';

import { DEFAULT_ALERT_RULES } from './demo/default-alert-rules';
import { generateDataset } from './demo/generate-dataset';
import type { ScenarioId } from './demo/scenarios';
import { InMemoryAlertRepository } from './in-memory/in-memory-alert-repository';
import { InMemoryTelemetryRepository } from './in-memory/in-memory-telemetry-repository';
import { openCapacitorDatabase } from './sqlite/capacitor-sql-database';
import { SqliteAlertRepository } from './sqlite/sqlite-alert-repository';

/** Fixed seed: every launch generates the same traffic, so the demo is reproducible. */
export const DEMO_SEED = 42;
/** Incident playing in the last 15 minutes of the demo day, until Settings loads another. */
export const DEMO_SCENARIO: ScenarioId = 'dependency-503';

/**
 * The demo telemetry stays in memory on every platform: it is regenerated from a fixed seed
 * on each launch, so storing it would only copy data the app can rebuild in a moment.
 */
export function createTelemetryRepository(nowMs: number, scenario: ScenarioId = DEMO_SCENARIO): TelemetryRepository {
  return new InMemoryTelemetryRepository(generateDataset(DEMO_SEED, nowMs, scenario), nowMs);
}

/**
 * Alert rules and their history are the user's own data: on the phone they live in SQLite and
 * survive closing the app; in the browser (ionic serve, tests) they stay in memory.
 */
export function createAlertRepository(isNative: boolean = Capacitor.isNativePlatform()): AlertRepository {
  if (isNative) {
    return new SqliteAlertRepository(() => openCapacitorDatabase(), DEFAULT_ALERT_RULES);
  }
  return new InMemoryAlertRepository(DEFAULT_ALERT_RULES);
}
