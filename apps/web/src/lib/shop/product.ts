// What the shop sections render. The shapes follow what the Shopify Storefront
// API returns for a product (spec 005, "Product data rules"), so reading from
// Shopify is a mapping to these types and no component changes.

// An amount as Shopify gives it (`MoneyV2`), in whole minor units instead of a
// decimal string: 34900 with "EUR" is 349,00 €.
export type Money = {
  amountCents: number;
  currencyCode: string;
};

// Shopify's `Image`: only the address is always there.
export type ProductImage = {
  url: string;
  altText?: string;
  width?: number;
  height?: number;
};

// A product as a card shows it.
export type ProductSummary = {
  /** Shopify's global id: an opaque string. */
  id: string;
  /** What the address of the product page is built from. */
  handle: string;
  title: string;
  /** Free text written by the merchant: shown, never used as a key. */
  productType: string;
  image?: ProductImage;
  /** The lowest price among the variants. */
  price: Money;
  /** True when the variants do not all cost the same. */
  priceVaries: boolean;
  /** Only when it is greater than the price. */
  compareAtPrice?: Money;
  availableForSale: boolean;
  /** Working data that stands in for the catalogue: never a real offer. */
  isExample: boolean;
};

// A section of the shop is named by the handle of its Shopify collection,
// which is also part of its address (`/shop/modular-supports`). The store
// decides which sections exist and in what order (spec 005,
// decision 3); the example catalogue has its own.
export type ShopSection = string;

export type ShopSectionEntry = {
  key: ShopSection;
  title: string;
  href: string;
  /** The collection's image, shown by the large card of the home page. */
  image?: ProductImage;
};

// What the availability filter of a listing can ask for.
export const availabilities = ["in", "out"] as const;

export type Availability = (typeof availabilities)[number];

// A choice the buyer makes, such as the size. A product without choices has
// Shopify's single "Title" option, valued "Default Title".
export type ProductOption = {
  name: string;
  values: string[];
};

// One buyable version of a product (Shopify's `ProductVariant`).
export type ProductVariant = {
  /** Shopify's global id: what the cart is given. */
  id: string;
  title: string;
  sku?: string;
  selectedOptions: { name: string; value: string }[];
  price: Money;
  /** Only when it is greater than the price. */
  compareAtPrice?: Money;
  availableForSale: boolean;
  /** For sale, but out of stock: sent once it is back (backorder). */
  currentlyNotInStock: boolean;
};

// A row of the specifications table, from a `Label: value` line.
export type ProductSpecification = {
  label: string;
  value: string;
};

// A piece of the description's text, bold or italic as the merchant wrote it.
export type DescriptionRun =
  | { kind: "text"; text: string; bold?: true; italic?: true }
  | { kind: "break" };

// A block of the description (spec 007, decision 13). A heading of the
// merchant has no level: the page gives it one below its own.
export type DescriptionBlock =
  | { kind: "paragraph"; content: DescriptionRun[] }
  | { kind: "heading"; content: DescriptionRun[] }
  | { kind: "list"; ordered: boolean; items: DescriptionRun[][] };

// A product as its page shows it (spec 007, T2).
export type ProductDetail = ProductSummary & {
  /** Every photo, in the store's order. */
  images: ProductImage[];
  /** The merchant's description, with its paragraphs and formatting. */
  description: DescriptionBlock[];
  options: ProductOption[];
  variants: ProductVariant[];
  seo: { title?: string; description?: string };
  /** Made for the buyer's vehicle (decision 12): the variants are the vehicles already made. */
  madeToMeasure: boolean;
  /** "Características principais" (decision 14). */
  highlights: string[];
  specifications: ProductSpecification[];
};
