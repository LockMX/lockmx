import { describe, expect, test } from "vitest";
import {
  addExampleLine,
  decodeExampleLines,
  encodeExampleLines,
  exampleCart,
  removeExampleLine,
  updateExampleLine,
} from "@/server/shop/example-cart";

// The example cart (spec 007, T7). The helmet support (example-1) costs 89 €;
// the front tyre (example-4) has two sizes.
const HELMET = "example-1-variant-1";
const TYRE = "example-4-variant-1";

describe("the example lines", () => {
  test("adding a variant makes a line, and adding it again adds to that line", () => {
    const first = addExampleLine([], HELMET, 2);
    expect(first).toEqual({ ok: true, lines: [{ variantId: HELMET, quantity: 2 }] });

    const again = first.ok ? addExampleLine(first.lines, HELMET, 3) : first;
    expect(again).toEqual({ ok: true, lines: [{ variantId: HELMET, quantity: 5 }] });
  });

  test("a line never holds more than 10", () => {
    expect(addExampleLine([{ variantId: HELMET, quantity: 8 }], HELMET, 3)).toEqual({ ok: false, failure: "too-many" });
  });

  test("a variant the catalogue does not have, or does not sell, is not added", () => {
    expect(addExampleLine([], "example-99-variant-1", 1)).toEqual({ ok: false, failure: "invalid-item" });
    // The stickers (example-9) are not for sale.
    expect(addExampleLine([], "example-9-variant-1", 1)).toEqual({ ok: false, failure: "invalid-item" });
  });

  test("a line changes its quantity, or is removed", () => {
    const lines = [
      { variantId: HELMET, quantity: 1 },
      { variantId: TYRE, quantity: 1 },
    ];

    expect(updateExampleLine(lines, TYRE, 4)).toEqual({
      ok: true,
      lines: [
        { variantId: HELMET, quantity: 1 },
        { variantId: TYRE, quantity: 4 },
      ],
    });
    expect(updateExampleLine(lines, "example-2-variant-1", 4)).toEqual({ ok: false, failure: "not-found" });
    expect(removeExampleLine(lines, HELMET)).toEqual([{ variantId: TYRE, quantity: 1 }]);
  });
});

describe("exampleCart", () => {
  test("reads every price from the catalogue, and marks the cart and its lines as examples", () => {
    const cart = exampleCart("pt", [{ variantId: HELMET, quantity: 2 }]);

    expect(cart.isExample).toBe(true);
    expect(cart.totalQuantity).toBe(2);
    expect(cart.subtotal).toEqual({ amountCents: 17800, currencyCode: "EUR" });
    expect(cart.total).toEqual(cart.subtotal);
    expect(cart.lines).toEqual([
      expect.objectContaining({
        id: HELMET,
        variantId: HELMET,
        productTitle: "Suporte de exemplo para capacetes",
        productHandle: "example-helmet-support",
        options: [],
        quantity: 2,
        cost: { perUnit: { amountCents: 8900, currencyCode: "EUR" }, total: { amountCents: 17800, currencyCode: "EUR" } },
        isExample: true,
      }),
    ]);
  });

  test("keeps the chosen option of a variant, in the page's language", () => {
    const [line] = exampleCart("en", [{ variantId: TYRE, quantity: 1 }]).lines;

    expect(line?.options).toHaveLength(1);
    expect(line?.productTitle).toBe("Example front tyre");
  });

  test("leaves out a variant the catalogue no longer has", () => {
    expect(exampleCart("pt", [{ variantId: "example-99-variant-1", quantity: 1 }]).lines).toEqual([]);
  });
});

describe("the cookie value", () => {
  test("holds only ids and quantities, and reads back", () => {
    const lines = [
      { variantId: HELMET, quantity: 2 },
      { variantId: TYRE, quantity: 10 },
    ];

    const value = encodeExampleLines(lines);

    expect(value).toBe("example-1-variant-1*2.example-4-variant-1*10");
    expect(decodeExampleLines(value)).toEqual(lines);
    expect(decodeExampleLines("")).toEqual([]);
  });

  test.each([
    "example-1-variant-1",
    "example-1-variant-1*0",
    "example-1-variant-1*11",
    "example-1-variant-1*2*3",
    "example-1-variant-1*1.5",
    "gid://shopify/ProductVariant/1*1",
    "example-1-variant-1*1.example-1-variant-1*2",
    "<script>*1",
  ])("refuses a value this site did not write: %s", (value) => {
    expect(decodeExampleLines(value)).toBeNull();
  });
});
