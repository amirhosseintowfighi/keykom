import "server-only";
import { openSqlite, transaction, type Db } from "./sqlite";

declare global {
  // eslint-disable-next-line no-var
  var __keykomDb: Db | undefined;
}

/** Single shared connection. All queries use prepared statements with bound parameters. */
export function db(): Db {
  if (!globalThis.__keykomDb) {
    globalThis.__keykomDb = openSqlite(process.env.DATABASE_PATH || "./data/keykom.db");
  }
  return globalThis.__keykomDb;
}

export const now = () => Date.now();

type Param = null | number | bigint | string | Uint8Array;

export function one<T>(sql: string, ...params: unknown[]): T | undefined {
  return db().prepare(sql).get(...(params as Param[])) as T | undefined;
}

export function all<T>(sql: string, ...params: unknown[]): T[] {
  return db().prepare(sql).all(...(params as Param[])) as T[];
}

export function run(sql: string, ...params: unknown[]) {
  return db().prepare(sql).run(...(params as Param[]));
}

export function tx<T>(fn: () => T): T {
  return transaction(db(), fn);
}
