import { beforeEach, describe, expect, test, vi } from "vitest";
import type { Cart } from "@/lib/shop/cart";
import { addToCart, goToCheckout, removeLine, updateLine } from "@/server/shop/cart-actions";
import { CART_COOKIE, CART_COOKIE_OPTIONS } from "@/server/shop/cart-session";
import {
  addCartLines,
  createCart,
  readCart,
  readCheckoutUrl,
  removeCartLines,
  updateCartLines,
} from "@/server/shopify/cart";
import { getShopifyConfig } from "@/server/shopify/config";

const jar = vi.hoisted(() => ({ values: new Map<string, string>(), set: vi.fn(), delete: vi.fn() }));

vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: (name: string) => (jar.values.has(name) ? { name, value: jar.values.get(name)! } : undefined),
    set: jar.set,
    delete: jar.delete,
  }),
  headers: async () => new Headers({ "x-forwarded-for": "203.0.113.7" }),
}));

vi.mock("next/navigation", () => ({
  redirect: vi.fn((url: string) => {
    throw new Error(`redirect:${url}`);
  }),
}));

vi.mock("@/server/shopify/config", () => ({ getShopifyConfig: vi.fn() }));

vi.mock("@/server/shopify/cart", () => ({
  addCartLines: vi.fn(),
  createCart: vi.fn(),
  readCart: vi.fn(),
  readCheckoutUrl: vi.fn(),
  removeCartLines: vi.fn(),
  updateCartLines: vi.fn(),
}));

const config = { storeDomain: "lockmx.myshopify.com", privateToken: "shpat_x", apiVersion: "2026-10" };
const CART_ID = "gid://shopify/Cart/c1token?key=secret";
const OTHER_CART_ID = "gid://shopify/Cart/c2token?key=secret2";
const VARIANT = "gid://shopify/ProductVariant/11";
const LINE = "gid://shopify/CartLine/1?cart=c1token";
const context = { locale: "pt", buyerIp: "203.0.113.7" };

function cart(quantity = 1): Cart {
  const euros = { amountCents: 8900 * quantity, currencyCode: "EUR" };
  return {
    lines: [
      {
        id: LINE,
        variantId: VARIANT,
        productTitle: "Suporte",
        productHandle: "suporte",
        variantTitle: "Default Title",
        options: [],
        quantity,
        cost: { perUnit: { amountCents: 8900, currencyCode: "EUR" }, total: euros },
      },
    ],
    totalQuantity: quantity,
    subtotal: euros,
    total: euros,
    warnings: [],
  };
}

const shopifyCalls = [addCartLines, createCart, readCart, readCheckoutUrl, removeCartLines, updateCartLines];

beforeEach(() => {
  jar.values.clear();
  jar.set.mockReset();
  jar.delete.mockReset();
  for (const call of shopifyCalls) vi.mocked(call).mockReset();
  vi.mocked(getShopifyConfig).mockReturnValue(config);
});

describe("the input of the actions", () => {
  test.each([
    ["a quantity of 0", ["pt", VARIANT, 0]],
    ["a quantity of 11", ["pt", VARIANT, 11]],
    ["a quantity that is not whole", ["pt", VARIANT, 1.5]],
    ["a quantity as text", ["pt", VARIANT, "2"]],
    ["a variant id of another shape", ["pt", "gid://shopify/Product/1", 1]],
    ["an example variant with the store connected", ["pt", "example-1-variant-1", 1]],
    ["a language the site does not have", ["fr", VARIANT, 1]],
  ])("refuses %s before any call to Shopify", async (_, [locale, variantId, quantity]) => {
    expect(await addToCart(locale, variantId, quantity)).toEqual({ ok: false, failure: "invalid-item" });
    expect(await updateLine(locale, LINE, quantity)).toMatchObject({ ok: false });

    for (const call of shopifyCalls) expect(call).not.toHaveBeenCalled();
    expect(jar.set).not.toHaveBeenCalled();
  });

  test("refuses a line id of another shape", async () => {
    jar.values.set(CART_COOKIE, CART_ID);

    expect(await updateLine("pt", "gid://shopify/Cart/c1token?key=secret", 2)).toEqual({ ok: false, failure: "invalid-item" });
    expect(await removeLine("pt", "<script>")).toEqual({ ok: false, failure: "invalid-item" });
    for (const call of shopifyCalls) expect(call).not.toHaveBeenCalled();
  });

  // Decision: the browser never sends a price, a total or a stock state.
  test("no action takes a price or a total", () => {
    expect([addToCart.length, updateLine.length, removeLine.length, goToCheckout.length]).toEqual([3, 3, 2, 1]);
  });
});

describe("addToCart with the store", () => {
  test("without a cart, starts one with the line and keeps its id in the cookie", async () => {
    vi.mocked(createCart).mockResolvedValue({ ok: true, cartId: CART_ID, cart: cart(2) });

    const result = await addToCart("pt", VARIANT, 2);

    expect(createCart).toHaveBeenCalledWith(config, context, [{ variantId: VARIANT, quantity: 2 }]);
    expect(jar.set).toHaveBeenCalledExactlyOnceWith(CART_COOKIE, CART_ID, CART_COOKIE_OPTIONS);
    expect(result).toEqual({ ok: true, cart: cart(2) });
    expect(JSON.stringify(result)).not.toContain("secret");
  });

  test("with a cart, adds to it and leaves the cookie as it is", async () => {
    jar.values.set(CART_COOKIE, CART_ID);
    vi.mocked(readCart).mockResolvedValue({ ok: true, cartId: CART_ID, cart: cart(1) });
    vi.mocked(addCartLines).mockResolvedValue({ ok: true, cartId: CART_ID, cart: cart(3) });

    const result = await addToCart("pt", VARIANT, 2);

    expect(addCartLines).toHaveBeenCalledWith(config, context, CART_ID, [{ variantId: VARIANT, quantity: 2 }]);
    expect(createCart).not.toHaveBeenCalled();
    expect(jar.set).not.toHaveBeenCalled();
    expect(result).toEqual({ ok: true, cart: cart(3) });
  });

  test("an expired or unknown cart starts a new one", async () => {
    jar.values.set(CART_COOKIE, CART_ID);
    vi.mocked(readCart).mockResolvedValue({ ok: false, failure: "not-found" });
    vi.mocked(createCart).mockResolvedValue({ ok: true, cartId: OTHER_CART_ID, cart: cart(1) });

    const result = await addToCart("pt", VARIANT, 1);

    expect(jar.set).toHaveBeenCalledExactlyOnceWith(CART_COOKIE, OTHER_CART_ID, CART_COOKIE_OPTIONS);
    expect(result.ok).toBe(true);
  });

  test("a cart that expires between the read and the addition also starts a new one", async () => {
    jar.values.set(CART_COOKIE, CART_ID);
    vi.mocked(readCart).mockResolvedValue({ ok: true, cartId: CART_ID, cart: cart(1) });
    vi.mocked(addCartLines).mockResolvedValue({ ok: false, failure: "not-found" });
    vi.mocked(createCart).mockResolvedValue({ ok: true, cartId: OTHER_CART_ID, cart: cart(1) });

    expect((await addToCart("pt", VARIANT, 1)).ok).toBe(true);
    expect(jar.set).toHaveBeenCalledWith(CART_COOKIE, OTHER_CART_ID, CART_COOKIE_OPTIONS);
  });

  test("never takes a line past 10, and asks Shopify for nothing more", async () => {
    jar.values.set(CART_COOKIE, CART_ID);
    vi.mocked(readCart).mockResolvedValue({ ok: true, cartId: CART_ID, cart: cart(8) });

    expect(await addToCart("pt", VARIANT, 3)).toEqual({ ok: false, failure: "too-many" });
    expect(addCartLines).not.toHaveBeenCalled();
  });

  test("a Shopify failure is the action's answer, and the cookie stays", async () => {
    jar.values.set(CART_COOKIE, CART_ID);
    vi.mocked(readCart).mockResolvedValue({ ok: false, failure: "unavailable" });

    expect(await addToCart("pt", VARIANT, 1)).toEqual({ ok: false, failure: "unavailable" });
    expect(createCart).not.toHaveBeenCalled();
    expect(jar.delete).not.toHaveBeenCalled();
  });
});

describe("updateLine and removeLine with the store", () => {
  test("change the line of the cart the cookie names", async () => {
    jar.values.set(CART_COOKIE, CART_ID);
    vi.mocked(updateCartLines).mockResolvedValue({ ok: true, cartId: CART_ID, cart: cart(4) });
    vi.mocked(removeCartLines).mockResolvedValue({ ok: true, cartId: CART_ID, cart: { ...cart(), lines: [] } });

    expect(await updateLine("pt", LINE, 4)).toEqual({ ok: true, cart: cart(4) });
    expect(updateCartLines).toHaveBeenCalledWith(config, context, CART_ID, [{ lineId: LINE, quantity: 4 }]);
    expect((await removeLine("pt", LINE)).ok).toBe(true);
    expect(removeCartLines).toHaveBeenCalledWith(config, context, CART_ID, [LINE]);
  });

  test("a cart Shopify no longer has is forgotten", async () => {
    jar.values.set(CART_COOKIE, CART_ID);
    vi.mocked(updateCartLines).mockResolvedValue({ ok: false, failure: "not-found" });

    expect(await updateLine("pt", LINE, 2)).toEqual({ ok: false, failure: "not-found" });
    expect(jar.delete).toHaveBeenCalledExactlyOnceWith(CART_COOKIE);
  });

  test("without a cart there is nothing to change", async () => {
    expect(await removeLine("pt", LINE)).toEqual({ ok: false, failure: "not-found" });
    expect(removeCartLines).not.toHaveBeenCalled();
  });
});

describe("goToCheckout with the store", () => {
  test("sends the visitor to a checkout address asked for now", async () => {
    jar.values.set(CART_COOKIE, CART_ID);
    vi.mocked(readCheckoutUrl).mockResolvedValue({ ok: true, checkoutUrl: "https://lockmx.pt/cart/c/c1token?key=secret" });

    await expect(goToCheckout("pt")).rejects.toThrow("redirect:https://lockmx.pt/cart/c/c1token?key=secret");
    expect(readCheckoutUrl).toHaveBeenCalledWith(config, context, CART_ID);
  });

  test("answers when it cannot", async () => {
    jar.values.set(CART_COOKIE, CART_ID);
    vi.mocked(readCheckoutUrl).mockResolvedValue({ ok: false, failure: "unavailable" });

    expect(await goToCheckout("pt")).toEqual({ ok: false, failure: "unavailable" });
    expect(await goToCheckout("xx")).toEqual({ ok: false, failure: "invalid-item" });
  });
});

describe("the example cart, without the store", () => {
  beforeEach(() => {
    vi.mocked(getShopifyConfig).mockReturnValue(null);
  });

  test("keeps its lines in the cookie and reads the prices from the catalogue", async () => {
    const result = await addToCart("pt", "example-1-variant-1", 2);

    expect(jar.set).toHaveBeenCalledExactlyOnceWith(CART_COOKIE, "example:example-1-variant-1*2", CART_COOKIE_OPTIONS);
    expect(result.ok && result.cart.subtotal).toEqual({ amountCents: 17800, currencyCode: "EUR" });
    expect(result.ok && result.cart.isExample).toBe(true);
    for (const call of shopifyCalls) expect(call).not.toHaveBeenCalled();
  });

  test("adds to the lines already there, changes and removes them", async () => {
    jar.values.set(CART_COOKIE, "example:example-1-variant-1*2");

    await addToCart("pt", "example-4-variant-1", 1);
    expect(jar.set).toHaveBeenLastCalledWith(
      CART_COOKIE,
      "example:example-1-variant-1*2.example-4-variant-1*1",
      CART_COOKIE_OPTIONS,
    );

    await updateLine("pt", "example-1-variant-1", 5);
    expect(jar.set).toHaveBeenLastCalledWith(CART_COOKIE, "example:example-1-variant-1*5", CART_COOKIE_OPTIONS);

    await removeLine("pt", "example-1-variant-1");
    expect(jar.set).toHaveBeenLastCalledWith(CART_COOKIE, "example:", CART_COOKIE_OPTIONS);
  });

  test("refuses a Shopify variant id", async () => {
    expect(await addToCart("pt", VARIANT, 1)).toEqual({ ok: false, failure: "invalid-item" });
    expect(jar.set).not.toHaveBeenCalled();
  });

  test("leads the checkout to the page that says the cart is an example", async () => {
    jar.values.set(CART_COOKIE, "example:example-1-variant-1*1");

    await expect(goToCheckout("en")).rejects.toThrow("redirect:/en/cart/example-checkout");
  });

  test("an empty cart has no checkout", async () => {
    expect(await goToCheckout("pt")).toEqual({ ok: false, failure: "not-found" });
  });
});
