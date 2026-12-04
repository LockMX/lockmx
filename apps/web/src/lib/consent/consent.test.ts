import { describe, expect, test } from "vitest";
import {
  CONSENT_COOKIE,
  CONSENT_COOKIE_ATTRIBUTES,
  CONSENT_PURPOSES,
  CONSENT_VERSION,
  encodeConsent,
  parseConsent,
} from "@/lib/consent/consent";

const DAY = new Date("2026-12-04T15:30:00Z");

// Spec 008, decision 7.
describe("the consent cookie", () => {
  test("is lockmx_consent, on the whole site, SameSite=Lax, for 184 days", () => {
    expect(CONSENT_COOKIE).toBe("lockmx_consent");
    expect(CONSENT_COOKIE_ATTRIBUTES).toEqual({ path: "/", sameSite: "Lax", maxAge: 184 * 24 * 60 * 60 });
  });

  test("version 1 asks only for remembering the cart", () => {
    expect(CONSENT_VERSION).toBe(1);
    expect(CONSENT_PURPOSES).toEqual(["cart"]);
  });
});

describe("encodeConsent", () => {
  test("writes the version, one flag per purpose and the day of the choice", () => {
    expect(encodeConsent({ cart: true }, DAY)).toBe("1.1.20261204");
    expect(encodeConsent({ cart: false }, DAY)).toBe("1.0.20261204");
  });

  test("gives a URL-safe value", () => {
    expect(encodeConsent({ cart: true }, DAY)).toMatch(/^[A-Za-z0-9._~-]+$/);
  });
});

// Spec 008, decision 8.
describe("parseConsent", () => {
  test("reads an encoded choice back", () => {
    for (const cart of [true, false]) {
      expect(parseConsent(encodeConsent({ cart }, DAY), DAY)).toEqual({ cart });
    }
  });

  test.each([
    ["no value", undefined],
    ["an empty value", ""],
    ["another version", "2.1.20261204"],
    ["a missing flag", "1..20261204"],
    ["an extra flag", "1.10.20261204"],
    ["a flag that is not 0 or 1", "1.2.20261204"],
    ["a missing date", "1.1"],
    ["an extra part", "1.1.20261204.x"],
    ["a malformed date", "1.1.2026-12-04"],
    ["a day that does not exist", "1.1.20260230"],
    ["a month that does not exist", "1.1.20261304"],
    ["a future date", "1.1.20261205"],
  ])("finds no choice in %s", (_, value) => {
    expect(parseConsent(value, DAY)).toBeNull();
  });

  test("finds no choice once 6 calendar months have passed", () => {
    expect(parseConsent("1.1.20260604", DAY)).toBeNull();
    expect(parseConsent("1.1.20250604", DAY)).toBeNull();
  });

  test("keeps a choice made on the day before the 6 months end", () => {
    expect(parseConsent("1.1.20260605", DAY)).toEqual({ cart: true });
  });

  test("keeps a choice made today", () => {
    expect(parseConsent("1.0.20261204", DAY)).toEqual({ cart: false });
  });

  test("counts months from the end of a longer month", () => {
    // 31 August plus 6 months has no 31 February: the choice lasts to the
    // end of February.
    expect(parseConsent("1.1.20260831", new Date("2027-02-28T12:00:00Z"))).toEqual({ cart: true });
    expect(parseConsent("1.1.20260831", new Date("2027-03-01T12:00:00Z"))).toBeNull();
  });
});
