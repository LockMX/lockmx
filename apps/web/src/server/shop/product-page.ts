import "server-only";
import { cache } from "react";
import type { Locale } from "@/lib/i18n/config";
import type { ProductDetail } from "@/lib/shop/product";
import { exampleProduct } from "@/server/shop/example-catalogue";
import { getShopifyConfig } from "@/server/shopify/config";
import { readProduct } from "@/server/shopify/product";

// The product a page shows (spec 007, T2). The page asks here and does not
// know where the answer comes from: the store once it is connected, the
// example data until then (spec 005, decision 5). Null for a product the shop
// does not have; a connected store that fails gives null, never an example.
// Once per request: the page and its metadata both ask (bundled Next.js docs,
// 01-getting-started/06-fetching-data.md, `React.cache`).
export const getProduct = cache(async (locale: Locale, handle: string): Promise<ProductDetail | null> => {
  const config = getShopifyConfig();
  if (!config) return exampleProduct(locale, handle) ?? null;
  return readProduct(config, locale, handle);
});
