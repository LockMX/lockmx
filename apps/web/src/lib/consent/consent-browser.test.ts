import { afterEach, describe, expect, test } from "vitest";
import { CONSENT_COOKIE, encodeConsent } from "@/lib/consent/consent";
import { consentCookieString, readConsent, writeConsent } from "@/lib/consent/consent-browser";

const DAY = new Date("2026-12-04T10:00:00Z");

afterEach(() => {
  document.cookie = `${CONSENT_COOKIE}=; Path=/; Max-Age=0`;
  document.cookie = "other=; Path=/; Max-Age=0";
});

// Spec 008, decision 7.
describe("consentCookieString", () => {
  test("sets the value on the whole site, SameSite=Lax, for 184 days", () => {
    expect(consentCookieString("1.1.20261204", false)).toBe(
      "lockmx_consent=1.1.20261204; Path=/; Max-Age=15897600; SameSite=Lax",
    );
  });

  test("is Secure only over https", () => {
    expect(consentCookieString("1.1.20261204", true)).toBe(
      "lockmx_consent=1.1.20261204; Path=/; Max-Age=15897600; SameSite=Lax; Secure",
    );
  });
});

describe("readConsent", () => {
  test("finds no choice without the cookie", () => {
    document.cookie = "other=1; Path=/";

    expect(readConsent(DAY)).toBeNull();
  });

  test("reads a valid choice among other cookies", () => {
    document.cookie = "other=1; Path=/";
    document.cookie = `${CONSENT_COOKIE}=${encodeConsent({ cart: true }, DAY)}; Path=/`;

    expect(readConsent(DAY)).toEqual({ cart: true });
  });

  test("finds no choice in a value it does not accept", () => {
    document.cookie = `${CONSENT_COOKIE}=1.1.29991231; Path=/`;

    expect(readConsent(DAY)).toBeNull();
  });
});

describe("writeConsent", () => {
  test("writes a choice the browser reads back", () => {
    writeConsent({ cart: false }, DAY);

    expect(document.cookie).toContain(`${CONSENT_COOKIE}=1.0.20261204`);
    expect(readConsent(DAY)).toEqual({ cart: false });
  });
});
