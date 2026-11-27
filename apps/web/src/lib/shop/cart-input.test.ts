import { describe, expect, test } from "vitest";
import {
  parseExampleVariantId,
  parseLineId,
  parseQuantity,
  parseShopifyVariantId,
} from "@/lib/shop/cart-input";

// What a cart action takes from the browser (spec 007, T7), checked before any
// call to Shopify.
describe("parseQuantity", () => {
  test("is a whole number from 1 to 10", () => {
    expect(parseQuantity(1)).toBe(1);
    expect(parseQuantity(10)).toBe(10);
  });

  test.each([0, 11, -1, 1.5, Number.NaN, Infinity, "2", null, undefined, {}])("refuses %s", (value) => {
    expect(parseQuantity(value)).toBeNull();
  });
});

describe("parseShopifyVariantId", () => {
  test("is a Shopify variant id", () => {
    expect(parseShopifyVariantId("gid://shopify/ProductVariant/4432001")).toBe("gid://shopify/ProductVariant/4432001");
  });

  test.each([
    "gid://shopify/Product/4432001",
    "gid://shopify/ProductVariant/abc",
    "gid://shopify/ProductVariant/1 ",
    "example-1-variant-1",
    "",
    42,
    null,
  ])("refuses %s", (value) => {
    expect(parseShopifyVariantId(value)).toBeNull();
  });
});

describe("parseExampleVariantId", () => {
  test("is the id of an example variant", () => {
    expect(parseExampleVariantId("example-3-variant-2")).toBe("example-3-variant-2");
  });

  test.each(["gid://shopify/ProductVariant/1", "example-3", "example-3-variant-2x", 3])("refuses %s", (value) => {
    expect(parseExampleVariantId(value)).toBeNull();
  });
});

describe("parseLineId", () => {
  test("is a Shopify cart line id, or the id of an example line", () => {
    const line = "gid://shopify/CartLine/0c4f5a4e-1b2c-4d3e-9f80-1a2b3c4d5e6f?cart=Z2NwLWV1cm9wZS13ZXN0NDowMUhT";
    expect(parseLineId(line)).toBe(line);
    expect(parseLineId("example-3-variant-2")).toBe("example-3-variant-2");
  });

  test.each([
    "gid://shopify/Cart/abc?key=secret",
    "gid://shopify/CartLine/",
    "gid://shopify/CartLine/a b",
    `gid://shopify/CartLine/${"a".repeat(600)}`,
    17,
    undefined,
  ])("refuses %s", (value) => {
    expect(parseLineId(value)).toBeNull();
  });
});
