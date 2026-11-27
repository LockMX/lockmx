import "server-only";
import type { Locale } from "@/lib/i18n/config";
import type {
  Money,
  ProductDetail,
  ProductImage,
  ProductSpecification,
  ProductVariant,
} from "@/lib/shop/product";
import {
  CONTEXT,
  IMAGE,
  IN_CONTEXT,
  PAGE_SIZE,
  PRODUCT_FIELDS,
  readInContext,
  toImage,
  toProductSummary,
  type ShopifyImage,
  type ShopifyProduct,
} from "@/server/shopify/catalogue";
import type { FetchFunction } from "@/server/shopify/client";
import { toDescription } from "@/server/shopify/description";
import type { ShopifyConfig } from "@/server/shopify/config";
import { parseMoney, type ShopifyMoney } from "@/server/shopify/money";

// What a product page reads from the store (spec 007, T2), mapped to the shape
// the page takes. Sources, read 2026-11-27, version 2026-10:
// - https://shopify.dev/docs/api/storefront/latest/queries/product (null for a
//   handle the channel does not have)
// - https://shopify.dev/docs/api/storefront/latest/objects/Product
//   (`metafields(identifiers:)` gives `[Metafield]!`, an entry null when absent)
// - https://shopify.dev/docs/api/storefront/latest/objects/ProductOption
//   (`values` is deprecated for `optionValues`)
// - https://shopify.dev/docs/apps/build/custom-data/metafields/list-of-data-types
//   (a list is stored as a JSON array; a boolean as "true" or "false")

// The metafields of the client's own products (decisions 12 to 14). Each needs
// storefront access in its definition, or the store answers null.
export const METAFIELDS = [
  { namespace: "lockmx", key: "made_to_measure" },
  { namespace: "lockmx", key: "highlights" },
  { namespace: "lockmx", key: "specifications" },
] as const;

type MetafieldKey = (typeof METAFIELDS)[number]["key"];

export type ShopifyMetafield = { namespace: string; key: string; value: string };

export type ShopifyVariant = {
  id: string;
  title: string;
  sku: string | null;
  selectedOptions: { name: string; value: string }[];
  price: ShopifyMoney;
  compareAtPrice: ShopifyMoney | null;
  availableForSale: boolean;
  currentlyNotInStock: boolean;
};

export type ShopifyProductDetail = ShopifyProduct & {
  descriptionHtml: string;
  images: { nodes: ShopifyImage[] };
  options: { name: string; optionValues: { name: string }[] }[];
  variants: { nodes: ShopifyVariant[] };
  seo: { title: string | null; description: string | null };
  metafields: (ShopifyMetafield | null)[];
};

// Up to one page of photos and variants, as many as a connection gives at once.
const PRODUCT_QUERY = `query Product($handle: String!, $metafields: [HasMetafieldsIdentifier!]!, ${CONTEXT}) ${IN_CONTEXT} {
  product(handle: $handle) {
    ${PRODUCT_FIELDS}
    descriptionHtml
    images(first: ${PAGE_SIZE}) { nodes { ${IMAGE} } }
    options { name optionValues { name } }
    variants(first: ${PAGE_SIZE}) {
      nodes {
        id title sku availableForSale currentlyNotInStock
        selectedOptions { name value }
        price { amount currencyCode }
        compareAtPrice { amount currencyCode }
      }
    }
    seo { title description }
    metafields(identifiers: $metafields) { namespace key value }
  }
}`;

function greaterThan(price: Money, compareAt: Money | null): compareAt is Money {
  return (
    compareAt !== null &&
    compareAt.currencyCode === price.currencyCode &&
    compareAt.amountCents > price.amountCents
  );
}

// Null when its price cannot be read exactly: the product is then left out.
function toVariant(variant: ShopifyVariant): ProductVariant | null {
  const price = parseMoney(variant.price);
  if (!price) return null;
  const compareAt = variant.compareAtPrice && parseMoney(variant.compareAtPrice);

  return {
    id: variant.id,
    title: variant.title,
    ...(variant.sku && { sku: variant.sku }),
    selectedOptions: variant.selectedOptions,
    price,
    ...(greaterThan(price, compareAt) && { compareAtPrice: compareAt }),
    availableForSale: variant.availableForSale,
    currentlyNotInStock: variant.currentlyNotInStock,
  };
}

function metafieldValue(metafields: (ShopifyMetafield | null)[], key: MetafieldKey): string | undefined {
  return metafields.find((each) => each?.namespace === "lockmx" && each.key === key)?.value;
}

// A list of single-line texts; anything else is an empty list.
function parseTextList(value: string | undefined): string[] {
  if (value === undefined) return [];
  let parsed: unknown;
  try {
    parsed = JSON.parse(value);
  } catch {
    return [];
  }
  if (!Array.isArray(parsed) || !parsed.every((each) => typeof each === "string")) return [];
  return parsed.map((each: string) => each.trim()).filter((each) => each !== "");
}

// "Label: value", split at the first colon; a line without both is left out.
function toSpecification(line: string): ProductSpecification[] {
  const colon = line.indexOf(":");
  const label = line.slice(0, colon).trim();
  const value = line.slice(colon + 1).trim();
  if (colon < 0 || label === "" || value === "") return [];
  return [{ label, value }];
}

function toImages(images: ShopifyImage[]): ProductImage[] {
  return images.flatMap((image) => toImage(image) ?? []);
}

export function toProductDetail(product: ShopifyProductDetail): ProductDetail | null {
  const summary = toProductSummary(product);
  const variants = product.variants.nodes.map(toVariant);
  if (!summary || variants.some((variant) => variant === null)) return null;

  return {
    ...summary,
    images: toImages(product.images.nodes),
    description: toDescription(product.descriptionHtml),
    options: product.options.map(({ name, optionValues }) => ({
      name,
      values: optionValues.map((value) => value.name),
    })),
    variants: variants as ProductVariant[],
    seo: {
      ...(product.seo.title && { title: product.seo.title }),
      ...(product.seo.description && { description: product.seo.description }),
    },
    madeToMeasure: metafieldValue(product.metafields, "made_to_measure") === "true",
    highlights: parseTextList(metafieldValue(product.metafields, "highlights")),
    specifications: parseTextList(metafieldValue(product.metafields, "specifications")).flatMap(
      toSpecification,
    ),
  };
}

// Null for a handle the store does not have, a product that cannot be read
// exactly, or a failed read (logged with the kind of error only).
export async function readProduct(
  config: ShopifyConfig,
  locale: Locale,
  handle: string,
  fetchFn?: FetchFunction,
): Promise<ProductDetail | null> {
  const data = await readInContext<{ product: ShopifyProductDetail | null }>(
    "product",
    config,
    locale,
    { query: PRODUCT_QUERY, variables: { handle, metafields: METAFIELDS } },
    fetchFn,
  );
  if (!data?.product) return null;
  return toProductDetail(data.product);
}
