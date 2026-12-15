/**
 * Creates (or resets) a panel owner account. No default credentials exist anywhere in the app.
 *   npm run admin:create                 (interactive)
 *   ADMIN_NAME=.. ADMIN_EMAIL=.. ADMIN_PASSWORD=.. npm run admin:create   (non-interactive)
 */
import readline from "node:readline";
import { Writable } from "node:stream";
import { openDb } from "./db";
import { hashPassword } from "../lib/auth/password";

async function ask(q: string, hidden = false): Promise<string> {
  let muted = false;
  const out = new Writable({ write(chunk, _enc, cb) { if (!muted) process.stdout.write(chunk); cb(); } });
  const rl = readline.createInterface({ input: process.stdin, output: out, terminal: true });
  return new Promise((resolve) => {
    rl.question(q, (a) => { rl.close(); if (hidden) process.stdout.write("\n"); resolve(a.trim()); });
    muted = hidden;
  });
}

const name = process.env.ADMIN_NAME || (await ask("Name: "));
const email = (process.env.ADMIN_EMAIL || (await ask("Email: "))).toLowerCase();
const password = process.env.ADMIN_PASSWORD || (await ask("Password (min 10 chars): ", true));
if (!name || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) { console.error("Invalid name or email."); process.exit(1); }
if (password.length < 10) { console.error("Password must be at least 10 characters."); process.exit(1); }

const db = openDb();
const hash = await hashPassword(password);
const existing = db.prepare("SELECT id FROM admin_users WHERE email = ?").get(email) as { id: number } | undefined;
if (existing) {
  db.prepare("UPDATE admin_users SET name = ?, password_hash = ?, role = 'owner', is_active = 1 WHERE id = ?").run(name, hash, existing.id);
  db.prepare("DELETE FROM sessions WHERE kind = 'admin' AND subject_id = ?").run(existing.id);
  console.log(`Owner account updated: ${email}`);
} else {
  db.prepare("INSERT INTO admin_users (name, email, password_hash, role, is_active, created_at) VALUES (?, ?, ?, 'owner', 1, ?)").run(name, email, hash, Date.now());
  console.log(`Owner account created: ${email}`);
}
db.close();
