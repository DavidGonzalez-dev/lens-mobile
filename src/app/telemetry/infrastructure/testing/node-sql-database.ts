import { DatabaseSync } from 'node:sqlite';

import type { SqlDatabase, SqlValue } from '../sqlite/sql-database';

/** SqlDatabase over Node's built-in SQLite, for tests: the same SQL the phone runs. */
export class NodeSqlDatabase implements SqlDatabase {
  constructor(readonly raw: DatabaseSync = new DatabaseSync(':memory:')) {}

  async execute(sql: string): Promise<void> {
    this.raw.exec(sql);
  }

  async run(sql: string, params: SqlValue[] = []): Promise<{ changes: number }> {
    const { changes } = this.raw.prepare(sql).run(...params);
    return { changes: Number(changes) };
  }

  async query<T>(sql: string, params: SqlValue[] = []): Promise<T[]> {
    // node:sqlite returns null-prototype objects; spread them into plain ones.
    return this.raw
      .prepare(sql)
      .all(...params)
      .map((row) => ({ ...row }) as T);
  }
}
