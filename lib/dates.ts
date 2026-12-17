/**
 * Calendar-date helpers shared by server and browser. A date is a Gregorian 'YYYY-MM-DD' string;
 * Jalali (Persian) display comes from Intl, so no conversion tables are kept here.
 */
const ISO = /^\d{4}-\d{2}-\d{2}$/;

export function parseIso(s: string | null | undefined): Date | null {
  if (!s || !ISO.test(s)) return null;
  const d = new Date(`${s}T00:00:00Z`);
  return Number.isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== s ? null : d;
}

export const isIso = (s: unknown): s is string => typeof s === "string" && parseIso(s) !== null;
export const toIso = (d: Date) => d.toISOString().slice(0, 10);

export function addDays(s: string, n: number): string {
  const d = parseIso(s)!;
  d.setUTCDate(d.getUTCDate() + n);
  return toIso(d);
}

export function diffDays(from: string, to: string): number {
  return Math.round((parseIso(to)!.getTime() - parseIso(from)!.getTime()) / 86_400_000);
}

/** Today's date in Iran. */
export function todayTehran(now = Date.now()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Tehran", year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
}

/** Every night of a stay: [checkIn, checkOut). */
export function nightsOf(checkIn: string, checkOut: string): string[] {
  const out: string[] = [];
  for (let d = checkIn; d < checkOut; d = addDays(d, 1)) out.push(d);
  return out;
}

/** In Iran the weekend nights are Thursday and Friday. */
export const isWeekendNight = (s: string) => [4, 5].includes(parseIso(s)!.getUTCDay());

const jFmt = new Intl.DateTimeFormat("en-u-ca-persian-nu-latn", { timeZone: "UTC", year: "numeric", month: "numeric", day: "numeric" });
export function jParts(s: string): { y: number; m: number; d: number } {
  const p = Object.fromEntries(jFmt.formatToParts(parseIso(s)!).map((x) => [x.type, x.value]));
  return { y: Number(p.year), m: Number(p.month), d: Number(p.day) };
}

export function faDate(s: string, style: "long" | "short" | "weekday" | "month" = "long"): string {
  const d = parseIso(s);
  if (!d) return "—";
  const o: Intl.DateTimeFormatOptions =
    style === "short" ? { month: "short", day: "numeric" }
    : style === "weekday" ? { weekday: "long", day: "numeric", month: "long" }
    : style === "month" ? { month: "long", year: "numeric" }
    : { day: "numeric", month: "long", year: "numeric" };
  return new Intl.DateTimeFormat("fa-IR-u-ca-persian", { timeZone: "UTC", ...o }).format(d);
}

/** Jalali month containing `s`: its first day, its length and how many blank cells precede it in a Saturday-first week. */
export function jMonth(s: string): { first: string; length: number; lead: number; title: string } {
  const { d } = jParts(s);
  const first = addDays(s, 1 - d);
  const m = jParts(first).m;
  let length = 29;
  while (length < 31 && jParts(addDays(first, length)).m === m) length++;
  return { first, length, lead: (parseIso(first)!.getUTCDay() + 1) % 7, title: faDate(first, "month") };
}

/** First day of the next / previous Jalali month. */
export const nextJMonth = (s: string) => { const m = jMonth(s); return addDays(m.first, m.length); };
export const prevJMonth = (s: string) => jMonth(addDays(jMonth(s).first, -1)).first;

/** Gregorian date for a Jalali y/m/d, or null if it doesn't exist. */
export function jalaliToIso(y: number, m: number, d: number): string | null {
  if (!(y > 1300 && y < 1600 && m >= 1 && m <= 12 && d >= 1 && d <= 31)) return null;
  const key = (p: { y: number; m: number; d: number }) => p.y * 512 + p.m * 32 + p.d;
  const want = key({ y, m, d });
  // Farvardin 1 falls on March 20-22; start there and walk.
  let s = toIso(new Date(Date.UTC(y + 621, 2, 21)));
  s = addDays(s, (m <= 6 ? (m - 1) * 31 : 186 + (m - 7) * 30) + d - 1);
  for (let i = 0; i < 4; i++) {
    const diff = want - key(jParts(s));
    if (diff === 0) return s;
    s = addDays(s, diff > 0 ? 1 : -1);
  }
  return key(jParts(s)) === want ? s : null;
}

/** Parses "1405/10/05" (Persian or Latin digits, / - or . separators). */
export function parseJalali(input: string): string | null {
  const t = input.replace(/[۰-۹]/g, (c) => String(c.charCodeAt(0) - 0x06f0)).replace(/[٠-٩]/g, (c) => String(c.charCodeAt(0) - 0x0660)).trim();
  const m = /^(\d{4})[/.-](\d{1,2})[/.-](\d{1,2})$/.exec(t);
  return m ? jalaliToIso(Number(m[1]), Number(m[2]), Number(m[3])) : null;
}
