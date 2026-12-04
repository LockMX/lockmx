// The visitor's cookie choice (spec 008, decisions 7 and 8; ADR 0017). Plain
// TypeScript, so the banner in the browser and the cart cookie on the server
// read it the same way. The date is always an argument, never the clock.

export const CONSENT_COOKIE = "lockmx_consent";

/** Raised when a purpose is added, so every earlier choice is asked again. */
export const CONSENT_VERSION = 1;

/**
 * The purposes the banner asks for, in the order of their flags. Necessary
 * cookies are always on and not stored.
 */
export const CONSENT_PURPOSES = ["cart"] as const;

export type ConsentPurpose = (typeof CONSENT_PURPOSES)[number];
export type ConsentChoice = Record<ConsentPurpose, boolean>;

// The longest six calendar months; `parseConsent` ends the choice on the day.
const VALID_MONTHS = 6;

/** Set by the browser: not `HttpOnly`; `Secure` only over `https:`. */
export const CONSENT_COOKIE_ATTRIBUTES = {
  path: "/",
  sameSite: "Lax",
  maxAge: 184 * 24 * 60 * 60,
} as const;

/**
 * `<version>.<flags>.<YYYYMMDD>`: one `1` or `0` per purpose, and the day of
 * the choice in UTC. For example `1.1.20261204`.
 */
export function encodeConsent(choice: ConsentChoice, now: Date): string {
  const flags = CONSENT_PURPOSES.map((purpose) => (choice[purpose] ? "1" : "0")).join("");
  return `${CONSENT_VERSION}.${flags}.${utcDay(now)}`;
}

const VALUE = new RegExp(`^${CONSENT_VERSION}\\.([01]{${CONSENT_PURPOSES.length}})\\.(\\d{4})(\\d{2})(\\d{2})$`);

/**
 * The choice a cookie value holds, or `null` for no choice: a value of
 * another version or shape, or a date that does not exist, is in the future,
 * or is 6 calendar months old or older.
 */
export function parseConsent(value: string | undefined, now: Date): ConsentChoice | null {
  const match = value === undefined ? null : VALUE.exec(value);
  if (!match) return null;
  const [, flags, year, month, day] = match;
  // Zero-padded, so the text compares as the dates do.
  if (`${year}${month}${day}` > utcDay(now)) return null;
  const chosen = { year: Number(year), month: Number(month), day: Number(day) };
  if (!isRealDay(chosen) || wholeMonthsSince(chosen, now) >= VALID_MONTHS) return null;
  return Object.fromEntries(CONSENT_PURPOSES.map((purpose, i) => [purpose, flags[i] === "1"])) as ConsentChoice;
}

type Day = { year: number; month: number; day: number };

function utcDay(date: Date): string {
  const pad = (n: number, width: number) => String(n).padStart(width, "0");
  return `${pad(date.getUTCFullYear(), 4)}${pad(date.getUTCMonth() + 1, 2)}${pad(date.getUTCDate(), 2)}`;
}

function isRealDay({ year, month, day }: Day): boolean {
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
}

function wholeMonthsSince(chosen: Day, now: Date): number {
  const today = { year: now.getUTCFullYear(), month: now.getUTCMonth() + 1, day: now.getUTCDate() };
  const monthsBetween = (today.year - chosen.year) * 12 + (today.month - chosen.month);
  // A month is whole once its day comes round again; a day that month lacks
  // (31 August to February) comes round on the first of the next month.
  return today.day < chosen.day ? monthsBetween - 1 : monthsBetween;
}
