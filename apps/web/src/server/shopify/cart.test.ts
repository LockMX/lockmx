import { beforeEach, describe, expect, test, vi } from "vitest";
import {
  addCartLines,
  createCart,
  readCart,
  readCheckoutUrl,
  removeCartLines,
  updateCartLines,
  type CartContext,
} from "@/server/shopify/cart";
import type { FetchFunction } from "@/server/shopify/client";
import type { ShopifyConfig } from "@/server/shopify/config";

const config: ShopifyConfig = {
  storeDomain: "lockmx.myshopify.com",
  privateToken: "shpat_secret_value_123",
  apiVersion: "2026-10",
};

const context: CartContext = { locale: "pt", buyerIp: "203.0.113.7" };

const CART_ID = "gid://shopify/Cart/c1-token?key=secret-key";

const euros = (amount: string) => ({ amount, currencyCode: "EUR" });

function shopifyLine(overrides: Record<string, unknown> = {}) {
  return {
    id: "gid://shopify/CartLine/1?cart=c1-token",
    quantity: 2,
    cost: { amountPerQuantity: euros("89.0"), compareAtAmountPerQuantity: null, totalAmount: euros("178.0") },
    merchandise: {
      id: "gid://shopify/ProductVariant/11",
      title: "Default Title",
      selectedOptions: [{ name: "Title", value: "Default Title" }],
      image: { url: "https://cdn.shopify.com/s/files/1/a.jpg", altText: null, width: 800, height: 600 },
      product: { title: "Suporte para capacetes", handle: "suporte-capacetes" },
    },
    ...overrides,
  };
}

function shopifyCart(lines = [shopifyLine()]) {
  return {
    id: CART_ID,
    totalQuantity: 2,
    cost: { subtotalAmount: euros("178.0"), totalAmount: euros("178.0") },
    lines: { nodes: lines },
  };
}

function answer(data: unknown): FetchFunction {
  return vi.fn(async () => Response.json({ data }, { headers: { "X-Shopify-API-Version": "2026-10" } }));
}

function payload(field: string, overrides: Record<string, unknown> = {}) {
  return { [field]: { cart: shopifyCart(), userErrors: [], warnings: [], ...overrides } };
}

function sent(fetchDouble: FetchFunction) {
  const [, init] = vi.mocked(fetchDouble).mock.calls[0]!;
  return {
    init: init!,
    body: JSON.parse(String(init?.body)) as { query: string; variables: Record<string, unknown> },
  };
}

beforeEach(() => {
  vi.spyOn(console, "error").mockImplementation(() => {});
});

describe("the cart requests", () => {
  const operations: [string, string, (fetchDouble: FetchFunction) => Promise<unknown>][] = [
    ["createCart", "cartCreate", (f) => createCart(config, context, [{ variantId: "v", quantity: 1 }], f)],
    ["addCartLines", "cartLinesAdd", (f) => addCartLines(config, context, CART_ID, [{ variantId: "v", quantity: 1 }], f)],
    ["updateCartLines", "cartLinesUpdate", (f) => updateCartLines(config, context, CART_ID, [{ lineId: "l", quantity: 3 }], f)],
    ["removeCartLines", "cartLinesRemove", (f) => removeCartLines(config, context, CART_ID, ["l"], f)],
  ];

  test.each(operations)("%s is never cached and carries the buyer's address", async (_, field, run) => {
    const fetchDouble = answer(payload(field));

    expect(await run(fetchDouble)).toMatchObject({ ok: true, cartId: CART_ID });

    const { init } = sent(fetchDouble);
    expect(init.cache).toBe("no-store");
    expect(new Headers(init.headers).get("Shopify-Storefront-Buyer-IP")).toBe("203.0.113.7");
  });

  test("a request is no-store, with the buyer's address and the page's language", async () => {
    const fetchDouble = answer(payload("cartLinesAdd"));

    await addCartLines(config, { locale: "en", buyerIp: "198.51.100.4" }, CART_ID, [{ variantId: "v", quantity: 1 }], fetchDouble);

    const { init, body } = sent(fetchDouble);
    expect(init.cache).toBe("no-store");
    expect(init.next).toBeUndefined();
    expect(new Headers(init.headers).get("Shopify-Storefront-Buyer-IP")).toBe("198.51.100.4");
    expect(body.query).toContain("@inContext(language: $language, country: $country)");
    expect(body.variables).toMatchObject({ cartId: CART_ID, language: "EN", country: "PT" });
  });

  test("a new cart is for a buyer in Portugal, with its first lines", async () => {
    const fetchDouble = answer(payload("cartCreate"));

    await createCart(config, context, [{ variantId: "gid://shopify/ProductVariant/11", quantity: 2 }], fetchDouble);

    expect(sent(fetchDouble).body.variables).toMatchObject({
      input: {
        lines: [{ merchandiseId: "gid://shopify/ProductVariant/11", quantity: 2 }],
        buyerIdentity: { countryCode: "PT" },
      },
      language: "PT_PT",
    });
  });

  test("an update names the line and its new quantity; a removal names the lines", async () => {
    const update = answer(payload("cartLinesUpdate"));
    const remove = answer(payload("cartLinesRemove"));

    await updateCartLines(config, context, CART_ID, [{ lineId: "line-1", quantity: 4 }], update);
    await removeCartLines(config, context, CART_ID, ["line-1"], remove);

    expect(sent(update).body.variables).toMatchObject({ cartId: CART_ID, lines: [{ id: "line-1", quantity: 4 }] });
    expect(sent(remove).body.variables).toMatchObject({ cartId: CART_ID, lineIds: ["line-1"] });
  });
});

describe("the cart it maps to", () => {
  test("gives the cart id apart from the cart, which holds no id of its own", async () => {
    const result = await readCart(config, context, CART_ID, answer({ cart: shopifyCart() }));

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.cartId).toBe(CART_ID);
    expect(JSON.stringify(result.cart)).not.toContain("secret-key");
    expect(JSON.stringify(result.cart)).not.toContain("gid://shopify/Cart/");
  });

  test("maps the lines and the totals as Shopify returns them", async () => {
    const result = await readCart(config, context, CART_ID, answer({ cart: shopifyCart() }));

    expect(result.ok && result.cart).toEqual({
      lines: [
        {
          id: "gid://shopify/CartLine/1?cart=c1-token",
          variantId: "gid://shopify/ProductVariant/11",
          productTitle: "Suporte para capacetes",
          productHandle: "suporte-capacetes",
          variantTitle: "Default Title",
          options: [],
          image: { url: "https://cdn.shopify.com/s/files/1/a.jpg", width: 800, height: 600 },
          quantity: 2,
          cost: {
            perUnit: { amountCents: 8900, currencyCode: "EUR" },
            total: { amountCents: 17800, currencyCode: "EUR" },
          },
        },
      ],
      totalQuantity: 2,
      subtotal: { amountCents: 17800, currencyCode: "EUR" },
      total: { amountCents: 17800, currencyCode: "EUR" },
      warnings: [],
    });
  });

  test("keeps the chosen options of a variant and its price before a reduction", async () => {
    const line = shopifyLine({
      cost: { amountPerQuantity: euros("80.0"), compareAtAmountPerQuantity: euros("95.0"), totalAmount: euros("80.0") },
      merchandise: {
        ...shopifyLine().merchandise,
        title: "120/80-19",
        selectedOptions: [{ name: "Medida", value: "120/80-19" }],
        image: null,
      },
    });

    const result = await readCart(config, context, CART_ID, answer({ cart: shopifyCart([line]) }));

    const [mapped] = result.ok ? result.cart.lines : [];
    expect(mapped?.options).toEqual([{ name: "Medida", value: "120/80-19" }]);
    expect(mapped?.cost.compareAtPerUnit).toEqual({ amountCents: 9500, currencyCode: "EUR" });
    expect(mapped).not.toHaveProperty("image");
  });

  test("an amount it cannot read exactly makes the cart unavailable, never a guessed price", async () => {
    const line = shopifyLine({
      cost: { amountPerQuantity: euros("89.001"), compareAtAmountPerQuantity: null, totalAmount: euros("178.0") },
    });

    expect(await readCart(config, context, CART_ID, answer({ cart: shopifyCart([line]) }))).toEqual({
      ok: false,
      failure: "unavailable",
    });
  });

  test("maps the warnings to a closed set, once each", async () => {
    const warnings = [
      { code: "MERCHANDISE_NOT_ENOUGH_STOCK" },
      { code: "MERCHANDISE_NOT_ENOUGH_STOCK" },
      { code: "MERCHANDISE_OUT_OF_STOCK" },
      { code: "PRODUCT_UNAVAILABLE_IN_BUYER_LOCATION" },
      { code: "DISCOUNT_NOT_FOUND" },
    ];

    const result = await addCartLines(
      config,
      context,
      CART_ID,
      [{ variantId: "v", quantity: 1 }],
      answer(payload("cartLinesAdd", { warnings })),
    );

    expect(result.ok && result.cart.warnings).toEqual([
      "not-enough-stock",
      "out-of-stock",
      "unavailable-here",
      "other",
    ]);
  });
});

describe("the failures", () => {
  test("a cart Shopify does not have is not found", async () => {
    expect(await readCart(config, context, CART_ID, answer({ cart: null }))).toEqual({
      ok: false,
      failure: "not-found",
    });
  });

  test("a user error about the cart id is a cart not found", async () => {
    const userErrors = [{ code: "INVALID", field: ["cartId"] }];

    const result = await addCartLines(config, context, CART_ID, [{ variantId: "v", quantity: 1 }], answer(payload("cartLinesAdd", { cart: null, userErrors })));

    expect(result).toEqual({ ok: false, failure: "not-found" });
  });

  test.each([
    ["INVALID_MERCHANDISE_LINE", "invalid-item"],
    ["MERCHANDISE_NOT_APPLICABLE", "invalid-item"],
    ["MAXIMUM_EXCEEDED", "too-many"],
    ["CART_TOO_LARGE", "too-many"],
    ["SERVICE_UNAVAILABLE", "unavailable"],
    ["SOMETHING_NEW", "unavailable"],
  ])("a user error %s is %s", async (code, failure) => {
    const userErrors = [{ code, field: ["lines", "0", "merchandiseId"] }];

    const result = await addCartLines(config, context, CART_ID, [{ variantId: "v", quantity: 1 }], answer(payload("cartLinesAdd", { userErrors })));

    expect(result).toEqual({ ok: false, failure });
  });

  test("a request that fails is unavailable, and logs only its kind", async () => {
    const failing: FetchFunction = vi.fn(async () => {
      throw new TypeError("fetch failed");
    });

    expect(await readCart(config, context, CART_ID, failing)).toEqual({ ok: false, failure: "unavailable" });
    const logged = vi.mocked(console.error).mock.calls.flat().join(" ");
    expect(logged).toContain("network");
    expect(logged).not.toContain(CART_ID);
    expect(logged).not.toContain("secret-key");
  });
});

describe("readCheckoutUrl", () => {
  test("asks for a fresh checkout address", async () => {
    const fetchDouble = answer({ cart: { checkoutUrl: "https://lockmx.pt/cart/c/c1-token?key=secret-key" } });

    expect(await readCheckoutUrl(config, context, CART_ID, fetchDouble)).toEqual({
      ok: true,
      checkoutUrl: "https://lockmx.pt/cart/c/c1-token?key=secret-key",
    });
    expect(sent(fetchDouble).init.cache).toBe("no-store");
  });

  test("a cart Shopify does not have is not found", async () => {
    expect(await readCheckoutUrl(config, context, CART_ID, answer({ cart: null }))).toEqual({
      ok: false,
      failure: "not-found",
    });
  });

  test("an address that is not secure is not followed", async () => {
    expect(
      await readCheckoutUrl(config, context, CART_ID, answer({ cart: { checkoutUrl: "javascript:alert(1)" } })),
    ).toEqual({ ok: false, failure: "unavailable" });
  });
});
