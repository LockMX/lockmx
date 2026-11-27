import type { Money, ProductImage } from "@/lib/shop/product";

// The cart as the pages show it (spec 007, T6). It never holds the cart's id:
// that stays on the server (spec 007, "The cart id never reaches the browser").

/** The most of one variant a line holds (spec 007, decision 16). */
export const MAX_LINE_QUANTITY = 10;

export type CartLine = {
  /** Shopify's id of the line, which an update or a removal names. */
  id: string;
  variantId: string;
  productTitle: string;
  productHandle: string;
  /** Shopify's title of the variant, "Default Title" for a product with no choice. */
  variantTitle: string;
  /** The values chosen, with the option they belong to. Left out for "Default Title". */
  options: { name: string; value: string }[];
  image?: ProductImage;
  quantity: number;
  /** As Shopify returns them, never worked out here. */
  cost: {
    perUnit: Money;
    compareAtPerUnit?: Money;
    total: Money;
  };
  /** Working data, not an offer: the example cart (T7). */
  isExample?: boolean;
};

/**
 * What Shopify changed in the cart on its own, or could not keep. A closed
 * set, so every one has its words in the dictionaries; Shopify's own message
 * is never shown.
 */
export type CartWarning = "not-enough-stock" | "out-of-stock" | "unavailable-here" | "other";

export type Cart = {
  lines: CartLine[];
  /** The number of items: the sum of the quantities. */
  totalQuantity: number;
  /** Before taxes and shipping, as Shopify returns it. */
  subtotal: Money;
  /** Shopify's estimate of what the buyer pays at checkout. */
  total: Money;
  warnings: CartWarning[];
  isExample?: boolean;
};

/** Why a cart action failed, in a closed set with words in the dictionaries. */
export type CartFailure =
  /** The cart is not there any more, or never was: a new one is started. */
  | "not-found"
  /** The variant or the line is not one Shopify knows or sells. */
  | "invalid-item"
  /** More than a line or a cart may hold. */
  | "too-many"
  /** Shopify did not answer, or answered with something unexpected. */
  | "unavailable";
