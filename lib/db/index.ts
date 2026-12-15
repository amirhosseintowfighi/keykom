import "server-only";
import Database from "better-sqlite3";
import fs from "node:fs";
import path from "node:path";
import { runMigrations } from "./migrate";

declare global {
  // eslint-disable-next-line no-var
  var __keykomDb: Database.Database | undefined;
}

/** Single shared connection. All queries use prepared statements with bound parameters. */
export function db(): Database.Database {
  if (!globalThis.__keykomDb) {
    const file = path.resolve(/*turbopackIgnore: true*/ process.env.DATABASE_PATH || "./data/keykom.db");
    fs.mkdirSync(path.dirname(file), { recursive: true });
    const conn = new Database(file);
    conn.pragma("journal_mode = WAL");
    conn.pragma("foreign_keys = ON");
    conn.pragma("busy_timeout = 5000");
    runMigrations(conn);
    globalThis.__keykomDb = conn;
  }
  return globalThis.__keykomDb;
}

export const now = () => Date.now();

export function one<T>(sql: string, ...params: unknown[]): T | undefined {
  return db().prepare(sql).get(...params) as T | undefined;
}

export function all<T>(sql: string, ...params: unknown[]): T[] {
  return db().prepare(sql).all(...params) as T[];
}

export function run(sql: string, ...params: unknown[]) {
  return db().prepare(sql).run(...params);
}

export function tx<T>(fn: () => T): T {
  return db().transaction(fn)();
}
