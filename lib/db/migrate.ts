import type { DatabaseSync } from "node:sqlite";
import fs from "node:fs";
import path from "node:path";

/** Applies every migrations/*.sql file once, in name order. */
export function runMigrations(conn: DatabaseSync) {
  conn.exec("CREATE TABLE IF NOT EXISTS _migrations (name TEXT PRIMARY KEY, applied_at INTEGER NOT NULL)");
  const dir = path.join(/*turbopackIgnore: true*/ process.cwd(), "migrations");
  if (!fs.existsSync(dir)) return;
  const done = new Set(
    (conn.prepare("SELECT name FROM _migrations").all() as { name: string }[]).map((r) => r.name),
  );
  for (const file of fs.readdirSync(dir).filter((f) => f.endsWith(".sql")).sort()) {
    if (done.has(file)) continue;
    const sql = fs.readFileSync(path.join(dir, file), "utf8");
    conn.exec("BEGIN IMMEDIATE");
    try {
      conn.exec(sql);
      conn.prepare("INSERT INTO _migrations (name, applied_at) VALUES (?, ?)").run(file, Date.now());
      conn.exec("COMMIT");
    } catch (err) {
      conn.exec("ROLLBACK");
      throw err;
    }
  }
}
