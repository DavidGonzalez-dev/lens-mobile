/** A value bound to a `?` placeholder. SQLite has no boolean: store 0/1. */
export type SqlValue = string | number | null;

/**
 * The few SQL operations the repositories need. The Capacitor plugin implements it on the
 * phone and Node's built-in SQLite in the tests, so the repository SQL runs for real in both.
 */
export interface SqlDatabase {
  /** Runs one or more statements without parameters (schema changes). */
  execute(sql: string): Promise<void>;
  /** Runs one statement with parameters and returns how many rows it changed. */
  run(sql: string, params?: SqlValue[]): Promise<{ changes: number }>;
  /** Runs a SELECT and returns its rows as objects keyed by column name. */
  query<T>(sql: string, params?: SqlValue[]): Promise<T[]>;
}
