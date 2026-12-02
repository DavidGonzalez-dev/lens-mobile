import { CapacitorSQLite, SQLiteConnection, type SQLiteDBConnection } from '@capacitor-community/sqlite';

import type { SqlDatabase, SqlValue } from './sql-database';

/** File name of the app database on the device. */
export const DATABASE_NAME = 'lens';

/** SqlDatabase over @capacitor-community/sqlite (Android). */
class CapacitorSqlDatabase implements SqlDatabase {
  constructor(private readonly connection: SQLiteDBConnection) {}

  async execute(sql: string): Promise<void> {
    await this.connection.execute(sql);
  }

  async run(sql: string, params: SqlValue[] = []): Promise<{ changes: number }> {
    const result = await this.connection.run(sql, params);
    return { changes: result.changes?.changes ?? 0 };
  }

  async query<T>(sql: string, params: SqlValue[] = []): Promise<T[]> {
    const result = await this.connection.query(sql, params);
    return (result.values ?? []) as T[];
  }
}

/** Opens (creating it the first time) the app database, reusing the connection if it exists. */
export async function openCapacitorDatabase(name: string = DATABASE_NAME): Promise<SqlDatabase> {
  const sqlite = new SQLiteConnection(CapacitorSQLite);
  await sqlite.checkConnectionsConsistency();
  const exists = (await sqlite.isConnection(name, false)).result;
  const connection = exists
    ? await sqlite.retrieveConnection(name, false)
    : await sqlite.createConnection(name, false, 'no-encryption', 1, false);
  await connection.open();
  return new CapacitorSqlDatabase(connection);
}
