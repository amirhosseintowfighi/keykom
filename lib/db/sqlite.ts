import { DatabaseSync } from "node:sqlite";
import fs from "node:fs";
import path from "node:path";
import { runMigrations } from "./migrate";

export type Db = DatabaseSync;

/** Opens (and migrates) the SQLite file using Node's built-in driver — no native npm build needed. */
export function openSqlite(file: string): Db {
  const resolved = path.resolve(/*turbopackIgnore: true*/ file);
  fs.mkdirSync(path.dirname(resolved), { recursive: true });
  const conn = new DatabaseSync(resolved);
  conn.exec("PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 5000;");
  runMigrations(conn);
  return conn;
}

const depth = new WeakMap<Db, number>();

/** Runs fn atomically. Nested calls become savepoints, so an inner failure only rolls back its own part. */
export function transaction<T>(conn: Db, fn: () => T): T {
  const level = depth.get(conn) ?? 0;
  const sp = `sp_${level}`;
  conn.exec(level === 0 ? "BEGIN IMMEDIATE" : `SAVEPOINT ${sp}`);
  depth.set(conn, level + 1);
  try {
    const result = fn();
    conn.exec(level === 0 ? "COMMIT" : `RELEASE ${sp}`);
    return result;
  } catch (err) {
    conn.exec(level === 0 ? "ROLLBACK" : `ROLLBACK TO ${sp}; RELEASE ${sp}`);
    throw err;
  } finally {
    depth.set(conn, level);
  }
}
