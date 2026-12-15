import "server-only";
import { cookies, headers } from "next/headers";
import { createHash, randomBytes } from "node:crypto";
import { one, run } from "../db";

type Kind = "admin" | "customer";
const COOKIE: Record<Kind, string> = { admin: "kk_admin", customer: "kk_session" };
const TTL: Record<Kind, number> = { admin: 8 * 3600_000, customer: 30 * 24 * 3600_000 };

const sha = (v: string) => createHash("sha256").update(v).digest("hex");
const secure = () => process.env.NODE_ENV === "production" && !(process.env.SITE_URL || "").startsWith("http://");

export function cookieName(kind: Kind) {
  return secure() ? `__Host-${COOKIE[kind]}` : COOKIE[kind];
}

export async function createSession(kind: Kind, subjectId: number) {
  const token = randomBytes(32).toString("base64url");
  const t = Date.now();
  const ua = (await headers()).get("user-agent")?.slice(0, 200) ?? null;
  run("DELETE FROM sessions WHERE expires_at < ?", t);
  run("INSERT INTO sessions (id, kind, subject_id, expires_at, created_at, user_agent) VALUES (?, ?, ?, ?, ?, ?)",
    sha(token), kind, subjectId, t + TTL[kind], t, ua);
  (await cookies()).set(cookieName(kind), token, {
    httpOnly: true, secure: secure(), sameSite: "lax", path: "/", maxAge: TTL[kind] / 1000,
  });
}

export async function readSession(kind: Kind): Promise<number | null> {
  const token = (await cookies()).get(cookieName(kind))?.value;
  if (!token || token.length > 100) return null;
  const row = one<{ subject_id: number; expires_at: number }>(
    "SELECT subject_id, expires_at FROM sessions WHERE id = ? AND kind = ?", sha(token), kind);
  if (!row || row.expires_at < Date.now()) return null;
  return row.subject_id;
}

export async function destroySession(kind: Kind) {
  const jar = await cookies();
  const token = jar.get(cookieName(kind))?.value;
  if (token) run("DELETE FROM sessions WHERE id = ?", sha(token));
  jar.delete(cookieName(kind));
}

export function destroyAllSessions(kind: Kind, subjectId: number) {
  run("DELETE FROM sessions WHERE kind = ? AND subject_id = ?", kind, subjectId);
}
