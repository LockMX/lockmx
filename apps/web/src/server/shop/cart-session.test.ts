import { beforeEach, describe, expect, test, vi } from "vitest";
import { CONSENT_COOKIE, encodeConsent } from "@/lib/consent/consent";
import {
  CART_COOKIE,
  CART_COOKIE_OPTIONS,
  cartCookieOptions,
  decodeCartSession,
  forgetCart,
  readCartSession,
  saveExampleCart,
  saveShopifyCart,
} from "@/server/shop/cart-session";

const store = vi.hoisted(() => ({
  values: new Map<string, string>(),
  set: vi.fn(),
  delete: vi.fn(),
}));

vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: (name: string) => (store.values.has(name) ? { name, value: store.values.get(name)! } : undefined),
    set: store.set,
    delete: store.delete,
  }),
  headers: async () => new Headers({ host: "lockmx.com" }),
}));

const CART_ID = "gid://shopify/Cart/Z2NwLWV1cm9wZS13ZXN0NDowMUhT?key=4f3c2b1a0d9e8f7a";

beforeEach(() => {
  store.values.clear();
  store.set.mockReset();
  store.delete.mockReset();
});

// Spec 007, decision 17, as spec 008 (decision 4, T2) changes its life.
describe("the cart cookie", () => {
  test("is HttpOnly, Secure and SameSite=Lax, on the whole site, for the browser session", () => {
    expect(CART_COOKIE_OPTIONS).toEqual({
      httpOnly: true,
      secure: true,
      sameSite: "lax",
      path: "/",
    });
  });

  test("lasts the browser session without consent, and 30 days with it", () => {
    expect(cartCookieOptions("lockmx.com", false)).toEqual(CART_COOKIE_OPTIONS);
    expect(cartCookieOptions("lockmx.com", true)).toEqual({ ...CART_COOKIE_OPTIONS, maxAge: 2_592_000 });
  });

  test("is Secure on every address but a request to localhost itself", () => {
    expect(cartCookieOptions("lockmx.com", false)).toEqual(CART_COOKIE_OPTIONS);
    expect(cartCookieOptions("www.lockmx.com", false)).toEqual(CART_COOKIE_OPTIONS);
    expect(cartCookieOptions(null, false)).toEqual(CART_COOKIE_OPTIONS);
    expect(cartCookieOptions("localhost.lockmx.com", false)).toEqual(CART_COOKIE_OPTIONS);
    expect(cartCookieOptions("localhost:3000", false)).toEqual({ ...CART_COOKIE_OPTIONS, secure: false });
    expect(cartCookieOptions("127.0.0.1:3000", true)).toEqual({
      ...CART_COOKIE_OPTIONS,
      secure: false,
      maxAge: 2_592_000,
    });
  });

  test("holds only the cart id", async () => {
    await saveShopifyCart(CART_ID);

    expect(store.set).toHaveBeenCalledExactlyOnceWith(CART_COOKIE, CART_ID, CART_COOKIE_OPTIONS);
  });

  test("without the store, holds the example lines: only ids and quantities", async () => {
    await saveExampleCart([{ variantId: "example-1-variant-1", quantity: 2 }]);

    expect(store.set).toHaveBeenCalledExactlyOnceWith(CART_COOKIE, "example:example-1-variant-1*2", CART_COOKIE_OPTIONS);
  });

  test("is deleted when the cart is gone", async () => {
    await forgetCart();

    expect(store.delete).toHaveBeenCalledExactlyOnceWith(CART_COOKIE);
  });

  test("reads back the cart it names", async () => {
    store.values.set(CART_COOKIE, CART_ID);

    expect(await readCartSession(true)).toEqual({ kind: "shopify", cartId: CART_ID });
  });
});

// Spec 008, decision 9: each write reads the visitor's choice.
describe("the cart cookie and the cookie choice", () => {
  const remembered = { ...CART_COOKIE_OPTIONS, maxAge: 2_592_000 };

  test("lasts 30 days when the visitor chose to remember the cart", async () => {
    store.values.set(CONSENT_COOKIE, encodeConsent({ cart: true }, new Date()));

    await saveShopifyCart(CART_ID);
    await saveExampleCart([{ variantId: "example-1-variant-1", quantity: 2 }]);

    expect(store.set).toHaveBeenNthCalledWith(1, CART_COOKIE, CART_ID, remembered);
    expect(store.set).toHaveBeenNthCalledWith(2, CART_COOKIE, "example:example-1-variant-1*2", remembered);
  });

  test("lasts the session when the visitor refused", async () => {
    store.values.set(CONSENT_COOKIE, encodeConsent({ cart: false }, new Date()));

    await saveShopifyCart(CART_ID);

    expect(store.set).toHaveBeenCalledExactlyOnceWith(CART_COOKIE, CART_ID, CART_COOKIE_OPTIONS);
  });

  test("lasts the session when the choice is not valid", async () => {
    store.values.set(CONSENT_COOKIE, "1.1.29991231");

    await saveShopifyCart(CART_ID);

    expect(store.set).toHaveBeenCalledExactlyOnceWith(CART_COOKIE, CART_ID, CART_COOKIE_OPTIONS);
  });
});

describe("decodeCartSession", () => {
  test("no cookie is no cart", () => {
    expect(decodeCartSession(undefined, true)).toEqual({ kind: "none" });
    expect(decodeCartSession("", false)).toEqual({ kind: "none" });
  });

  test("with the store, only a Shopify cart id", () => {
    expect(decodeCartSession(CART_ID, true)).toEqual({ kind: "shopify", cartId: CART_ID });
    expect(decodeCartSession("example:example-1-variant-1*2", true)).toEqual({ kind: "none" });
  });

  test("without the store, only example lines", () => {
    expect(decodeCartSession("example:example-1-variant-1*2", false)).toEqual({
      kind: "example",
      lines: [{ variantId: "example-1-variant-1", quantity: 2 }],
    });
    expect(decodeCartSession(CART_ID, false)).toEqual({ kind: "none" });
  });

  test.each([
    "gid://shopify/Cart/abc",
    "gid://shopify/Cart/abc?key=",
    "gid://shopify/Cart/a b?key=c",
    "gid://shopify/CartLine/abc?key=c",
    "anything",
  ])("a value this site did not write is no cart: %s", (value) => {
    expect(decodeCartSession(value, true)).toEqual({ kind: "none" });
  });

  test("an example value this site did not write is no cart", () => {
    expect(decodeCartSession("example:example-1-variant-1*99", false)).toEqual({ kind: "none" });
  });
});
