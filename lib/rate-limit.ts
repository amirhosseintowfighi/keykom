import "server-only";
import { headers } from "next/headers";
import { one, run, tx } from "./db";

/** Fixed-window limiter persisted in SQLite (survives restarts, works for a single-node deployment). */
export function hit(key: string, limit: number, windowMs: number): { ok: boolean; retryAfterSec: number } {
  const t = Date.now();
  return tx(() => {
    const row = one<{ count: number; reset_at: number }>("SELECT count, reset_at FROM rate_limits WHERE key = ?", key);
    if (!row || row.reset_at <= t) {
      run("INSERT INTO rate_limits (key, count, reset_at) VALUES (?, 1, ?) ON CONFLICT(key) DO UPDATE SET count = 1, reset_at = excluded.reset_at", key, t + windowMs);
      return { ok: true, retryAfterSec: 0 };
    }
    if (row.count >= limit) return { ok: false, retryAfterSec: Math.ceil((row.reset_at - t) / 1000) };
    run("UPDATE rate_limits SET count = count + 1 WHERE key = ?", key);
    return { ok: true, retryAfterSec: 0 };
  });
}

export function clearLimit(key: string) {
  run("DELETE FROM rate_limits WHERE key = ?", key);
}

export async function clientIp(): Promise<string> {
  const h = await headers();
  if (process.env.TRUST_PROXY === "true") {
    const fwd = h.get("x-forwarded-for")?.split(",")[0]?.trim();
    if (fwd) return fwd.slice(0, 64);
    const real = h.get("x-real-ip");
    if (real) return real.slice(0, 64);
  }
  // Without a trusted proxy we cannot see the socket address from a server action; use a coarse bucket.
  return "direct";
}
