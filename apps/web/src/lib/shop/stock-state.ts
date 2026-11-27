import type { ProductVariant } from "@/lib/shop/product";

// The stock box of a product page (spec 007, decisions 4 and 11), from fields
// the storefront reads without the inventory scope: green, amber and red.
export type StockState = "in-stock" | "on-order" | "unavailable";

export function stockState(
  variant: Pick<ProductVariant, "availableForSale" | "currentlyNotInStock">,
): StockState {
  if (!variant.availableForSale) return "unavailable";
  return variant.currentlyNotInStock ? "on-order" : "in-stock";
}
