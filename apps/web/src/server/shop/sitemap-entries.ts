import "server-only";
import { productPath, shopPath, shopSectionPath } from "@/lib/site/public-paths";
import { readAllProducts, readSections } from "@/server/shopify/catalogue";
import { getShopifyConfig, type ShopifyConfig } from "@/server/shopify/config";

// The pages of the shop in the sitemap (spec 007, T11): the shop, its sections
// and every product published to the storefront, read from the store. Example
// data never enters it: without the store there are none. Handles are the
// same in both languages (open point 9), so one path serves both locales.

type ShopReads = {
  sections: (config: ShopifyConfig) => Promise<{ handle: string }[] | null>;
  products: (config: ShopifyConfig) => Promise<{ handle: string }[] | null>;
};

const storeReads: ShopReads = {
  sections: (config) => readSections(config, "pt"),
  products: (config) => readAllProducts(config, "pt"),
};

/** The paths of the shop, without the locale; a read that fails leaves its part out. */
export async function shopSitemapPaths(
  config: ShopifyConfig | null = getShopifyConfig(),
  reads: ShopReads = storeReads,
): Promise<string[]> {
  if (!config) return [];
  const [sections, products] = await Promise.all([reads.sections(config), reads.products(config)]);
  return [
    shopPath,
    ...(sections ?? []).map((section) => shopSectionPath(section.handle)),
    ...(products ?? []).map((product) => productPath(product.handle)),
  ];
}
