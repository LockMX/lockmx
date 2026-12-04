import { beforeEach, describe, expect, test, vi } from "vitest";
import { CONSENT_COOKIE, encodeConsent } from "@/lib/consent/consent";
import { CART_COOKIE, CART_COOKIE_OPTIONS } from "@/server/shop/cart-session";
import { applyCartConsent } from "@/server/shop/consent-actions";

const jar = vi.hoisted(() => ({ values: new Map<string, string>(), set: vi.fn() }));
const request = vi.hoisted(() => ({ host: "lockmx.com" }));

vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: (name: string) => (jar.values.has(name) ? { name, value: jar.values.get(name)! } : undefined),
    set: jar.set,
  }),
  headers: async () => new Headers({ host: request.host }),
}));

const CART_ID = "gid://shopify/Cart/c1token?key=secret";

beforeEach(() => {
  jar.values.clear();
  jar.set.mockReset();
  request.host = "lockmx.com";
});

// Spec 008, decision 9.
describe("applyCartConsent", () => {
  test("keeps an existing cart for 30 days once the visitor chose to remember it", async () => {
    jar.values.set(CART_COOKIE, CART_ID);
    jar.values.set(CONSENT_COOKIE, encodeConsent({ cart: true }, new Date()));

    await applyCartConsent();

    expect(jar.set).toHaveBeenCalledExactlyOnceWith(CART_COOKIE, CART_ID, { ...CART_COOKIE_OPTIONS, maxAge: 2_592_000 });
  });

  test("makes an existing cart last the session once the visitor refused", async () => {
    jar.values.set(CART_COOKIE, "example:example-1-variant-1*2");
    jar.values.set(CONSENT_COOKIE, encodeConsent({ cart: false }, new Date()));

    await applyCartConsent();

    expect(jar.set).toHaveBeenCalledExactlyOnceWith(CART_COOKIE, "example:example-1-variant-1*2", CART_COOKIE_OPTIONS);
  });

  test("sets nothing when there is no cart", async () => {
    jar.values.set(CONSENT_COOKIE, encodeConsent({ cart: true }, new Date()));

    await applyCartConsent();

    expect(jar.set).not.toHaveBeenCalled();
  });

  test("keeps the localhost rule for Secure", async () => {
    request.host = "localhost:3000";
    jar.values.set(CART_COOKIE, CART_ID);
    jar.values.set(CONSENT_COOKIE, encodeConsent({ cart: true }, new Date()));

    await applyCartConsent();

    expect(jar.set).toHaveBeenCalledExactlyOnceWith(CART_COOKIE, CART_ID, {
      ...CART_COOKIE_OPTIONS,
      secure: false,
      maxAge: 2_592_000,
    });
  });
});
