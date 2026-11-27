import "server-only";
import type { Metadata } from "next";
import type { ProductViewLabels } from "@/components/site/product-view";
import { cache } from "react";
import { htmlLang, type Locale } from "@/lib/i18n/config";
import { descriptionText } from "@/lib/shop/description";
import type { ProductDetail } from "@/lib/shop/product";
import { cartPath, localizedPath, productPath } from "@/lib/site/public-paths";
import { exampleProduct } from "@/server/shop/example-catalogue";
import { getShopifyConfig } from "@/server/shopify/config";
import { readPaymentMethods } from "@/server/shopify/payment";
import { readProduct } from "@/server/shopify/product";
import { getMessages } from "@/server/i18n/messages";
import type { Messages } from "@/server/i18n/messages/pt";
import { buildPageMetadata } from "@/server/site/page-metadata";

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

// About as much as a search result shows of a description.
const DESCRIPTION_LENGTH = 160;

function shortened(text: string): string {
  if (text.length <= DESCRIPTION_LENGTH) return text;
  const cut = text.slice(0, DESCRIPTION_LENGTH);
  return `${cut.slice(0, cut.lastIndexOf(" "))}…`;
}

// The store's SEO fields when the merchant wrote them; otherwise the title and
// the start of the description, as Shopify does, or the site's description.
export function productMetadata(locale: Locale, product: ProductDetail, siteDescription: string): Metadata {
  return buildPageMetadata({
    locale,
    path: productPath(product.handle),
    title: product.seo.title ?? product.title,
    description: product.seo.description ?? (shortened(descriptionText(product.description)) || siteDescription),
  });
}

// The metadata of the product page; none for a product the shop does not
// have, whose page is not found. The panel has none: a page in a slot does not
// change the metadata on a navigation in the site (T3 notes).
export async function productRouteMetadata(locale: Locale, handle: string): Promise<Metadata> {
  const product = await getProduct(locale, handle);
  if (!product) return {};
  const { metadata } = await getMessages(locale);
  return productMetadata(locale, product, metadata.description);
}

// The strings of the product view, for the page and the panel.
export function productViewLabels(shop: Messages["shop"]): ProductViewLabels {
  return {
    ...shop.productPage,
    example: shop.featured.example,
    compareAt: shop.product.compareAt,
    current: shop.product.current,
  };
}

// The names of the payment methods of the store, for the buying column (T8,
// open point 3): Shopify's codes the dictionaries name, in Shopify's order. A
// code they do not name is left out, never shown raw. None without the store,
// or when the read fails: no list is written by hand.
export async function paymentNames(
  names: Messages["shop"]["paymentMethods"],
  read: typeof readPaymentMethods = readPaymentMethods,
): Promise<string[] | undefined> {
  const config = getShopifyConfig();
  if (!config) return undefined;
  const codes = await read(config);
  if (!codes) return undefined;
  const known = names as Readonly<Record<string, string>>;
  return codes.flatMap((code) => known[code] ?? []);
}

// What the product view needs beyond the product, for the page and the panel.
export async function productViewProps(locale: Locale, shop: Messages["shop"]) {
  return {
    locale,
    priceLocale: htmlLang[locale],
    labels: productViewLabels(shop),
    cartHref: localizedPath(locale, cartPath),
    payment: await paymentNames(shop.paymentMethods),
  };
}
