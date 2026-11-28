import type { ProductVariant } from "@/lib/shop/product";

// The variant whose SKU and stock a product page shows until the buyer
// chooses one (spec 007, T8): the first for sale, or else the first. With
// "Desde", it may not be the cheapest.
export function shownVariant(variants: readonly ProductVariant[]): ProductVariant | undefined {
  return variants.find((variant) => variant.availableForSale) ?? variants[0];
}

// The reference a quote names (spec 007, T10): the one every variant shares,
// or none when they differ or have none.
export function sharedSku(variants: readonly ProductVariant[]): string | undefined {
  const skus = new Set(variants.map((variant) => variant.sku));
  const [only] = skus;
  return skus.size === 1 && only ? only : undefined;
}
