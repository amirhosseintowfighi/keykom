import { openSqlite } from "../lib/db/sqlite";

export function openDb() {
  return openSqlite(process.env.DATABASE_PATH || "./data/keykom.db");
}
