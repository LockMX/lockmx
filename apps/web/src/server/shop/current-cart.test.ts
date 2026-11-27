import { beforeEach, describe, expect, test, vi } from "vitest";
import { readCurrentCart } from "@/server/shop/current-cart";
import { readCart } from "@/server/shopify/cart";
import { getShopifyConfig } from "@/server/shopify/config";

const jar = vi.hoisted(() => ({ values: new Map<string, string>() }));

vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: (name: string) => (jar.values.has(name) ? { name, value: jar.values.get(name)! } : undefined),
  }),
  headers: async () => new Headers({ "x-forwarded-for": "203.0.113.7" }),
}));
vi.mock("@/server/shopify/config", () => ({ getShopifyConfig: vi.fn() }));
vi.mock("@/server/shopify/cart", () => ({ readCart: vi.fn() }));

const config = { storeDomain: "lockmx.myshopify.com", privateToken: "shpat_x", apiVersion: "2026-10" };
const CART_ID = "gid://shopify/Cart/c1token?key=secret";
const euros = { amountCents: 100, currencyCode: "EUR" };
const cart = { lines: [], totalQuantity: 1, subtotal: euros, total: euros, warnings: [] };

beforeEach(() => {
  jar.values.clear();
  vi.mocked(readCart).mockReset();
  vi.mocked(getShopifyConfig).mockReturnValue(config);
});

// What the cart page and the header's count read (spec 007, T7).
describe("readCurrentCart", () => {
  test("reads the cart the cookie names, for the buyer, in the page's language", async () => {
    jar.values.set("lockmx_cart", CART_ID);
    vi.mocked(readCart).mockResolvedValue({ ok: true, cartId: CART_ID, cart });

    expect(await readCurrentCart("en")).toEqual({ ok: true, cart });
    expect(readCart).toHaveBeenCalledWith(config, { locale: "en", buyerIp: "203.0.113.7" }, CART_ID);
  });

  test("no cookie, or a cart Shopify no longer has, is no cart", async () => {
    expect(await readCurrentCart("pt")).toEqual({ ok: true, cart: null });

    jar.values.set("lockmx_cart", CART_ID);
    vi.mocked(readCart).mockResolvedValue({ ok: false, failure: "not-found" });
    expect(await readCurrentCart("pt")).toEqual({ ok: true, cart: null });
  });

  test("a cart that cannot be read is a failure", async () => {
    jar.values.set("lockmx_cart", CART_ID);
    vi.mocked(readCart).mockResolvedValue({ ok: false, failure: "unavailable" });

    expect(await readCurrentCart("pt")).toEqual({ ok: false, failure: "unavailable" });
  });

  test("without the store, the example cart of the cookie", async () => {
    vi.mocked(getShopifyConfig).mockReturnValue(null);
    jar.values.set("lockmx_cart", "example:example-1-variant-1*2");

    const current = await readCurrentCart("pt");

    expect(current.ok && current.cart?.totalQuantity).toBe(2);
    expect(readCart).not.toHaveBeenCalled();
  });
});
