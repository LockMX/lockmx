import { MAX_LINE_QUANTITY } from "@/lib/shop/cart";

// What a cart action takes from the browser, checked on the server before any
// call to Shopify (spec 007, T7). Only ids and a quantity: never a price, a
// total or a stock state. Each parser gives the value, or null.

const SHOPIFY_VARIANT = /^gid:\/\/shopify\/ProductVariant\/\d{1,20}$/;
const EXAMPLE_VARIANT = /^example-\d{1,3}-variant-\d{1,3}$/;
// The documentation does not give the shape after the type; the length is
// bounded and spaces are refused.
const SHOPIFY_LINE = /^gid:\/\/shopify\/CartLine\/\S{1,400}$/;

/** A whole quantity from 1 to 10 (decision 16). Removal is its own action. */
export function parseQuantity(value: unknown): number | null {
  return Number.isInteger(value) && (value as number) >= 1 && (value as number) <= MAX_LINE_QUANTITY
    ? (value as number)
    : null;
}

export function parseShopifyVariantId(value: unknown): string | null {
  return typeof value === "string" && SHOPIFY_VARIANT.test(value) ? value : null;
}

export function parseExampleVariantId(value: unknown): string | null {
  return typeof value === "string" && EXAMPLE_VARIANT.test(value) ? value : null;
}

/** A Shopify cart line, or an example line, which is named by its variant. */
export function parseLineId(value: unknown): string | null {
  if (typeof value !== "string") return null;
  return SHOPIFY_LINE.test(value) || EXAMPLE_VARIANT.test(value) ? value : null;
}
