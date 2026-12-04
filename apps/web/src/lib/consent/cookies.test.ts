import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, test } from "vitest";
import { CONSENT_COOKIE, CONSENT_COOKIE_ATTRIBUTES } from "@/lib/consent/consent";
import { siteCookies } from "@/lib/consent/cookies";
import { CART_COOKIE, cartCookieOptions } from "@/server/shop/cart-session";

const DAY = 24 * 60 * 60;

// Every `export const <NAME>_COOKIE = "<name>"` in the source: a cookie the
// site sets is named by such a constant.
function cookieConstants(): string[] {
  const root = join(process.cwd(), "src");
  const files = readdirSync(root, { recursive: true, encoding: "utf8" }).filter(
    (file) => /\.tsx?$/.test(file) && !/\.test\.tsx?$/.test(file),
  );
  return files.flatMap((file) =>
    [...readFileSync(join(root, file), "utf8").matchAll(/export const \w+_COOKIE = "([^"]+)"/g)].map(
      (match) => match[1],
    ),
  );
}

// Spec 008, decision 12.
describe("siteCookies", () => {
  test("holds exactly the cookies the code names", () => {
    expect(cookieConstants().sort()).toEqual(siteCookies.map((cookie) => cookie.name).sort());
  });

  test("names the consent and cart cookies by their constants", () => {
    expect(siteCookies.map((cookie) => cookie.name)).toEqual([CONSENT_COOKIE, CART_COOKIE]);
  });

  test("are first-party cookies of LockMX", () => {
    for (const cookie of siteCookies) {
      expect(cookie).toMatchObject({ provider: "LockMX", party: "first" });
    }
  });

  test("give the lifetimes the code sets", () => {
    const lifetime = Object.fromEntries(siteCookies.map((cookie) => [cookie.name, cookie.lifetime]));

    expect(lifetime[CONSENT_COOKIE]).toBe("six-months");
    expect(CONSENT_COOKIE_ATTRIBUTES.maxAge).toBe(184 * DAY);

    expect(lifetime[CART_COOKIE]).toBe("session-or-30-days");
    expect(cartCookieOptions("lockmx.com", false)).not.toHaveProperty("maxAge");
    expect(cartCookieOptions("lockmx.com", true).maxAge).toBe(30 * DAY);
  });
});
