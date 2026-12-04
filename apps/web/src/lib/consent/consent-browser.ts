// The consent cookie in the browser (spec 008, decisions 7 and 8). Source:
// MDN, Document.cookie and Set-Cookie (read 2026-12-04): one cookie per write,
// attributes after semicolons, `Max-Age` in seconds; reading gives only
// `name=value` pairs, separated by "; ".
import {
  CONSENT_COOKIE,
  CONSENT_COOKIE_ATTRIBUTES,
  encodeConsent,
  parseConsent,
  type ConsentChoice,
} from "@/lib/consent/consent";

/**
 * The text that writes the cookie. `Secure` only over `https:`: WebKit drops
 * a `Secure` cookie over `http://localhost` (as with the cart cookie).
 */
export function consentCookieString(value: string, https: boolean): string {
  const { path, maxAge, sameSite } = CONSENT_COOKIE_ATTRIBUTES;
  return `${CONSENT_COOKIE}=${value}; Path=${path}; Max-Age=${maxAge}; SameSite=${sameSite}${https ? "; Secure" : ""}`;
}

/** The visitor's valid choice, or `null` when there is none. */
export function readConsent(now: Date = new Date()): ConsentChoice | null {
  const pair = document.cookie
    .split(";")
    .map((each) => each.trim())
    .find((each) => each.startsWith(`${CONSENT_COOKIE}=`));
  return parseConsent(pair?.slice(CONSENT_COOKIE.length + 1), now);
}

export function writeConsent(choice: ConsentChoice, now: Date = new Date()): void {
  document.cookie = consentCookieString(encodeConsent(choice, now), window.location.protocol === "https:");
}
