import "server-only";
import type { Locale } from "@/lib/i18n/config";
import type { Cart, CartFailure, CartLine, CartWarning } from "@/lib/shop/cart";
import type { Money } from "@/lib/shop/product";
import {
  CONTEXT,
  COUNTRY,
  IMAGE,
  IN_CONTEXT,
  LANGUAGE,
  PAGE_SIZE,
  toImage,
  type ShopifyImage,
} from "@/server/shopify/catalogue";
import { storefrontQuery, type FetchFunction } from "@/server/shopify/client";
import type { ShopifyConfig } from "@/server/shopify/config";
import { parseMoney, type ShopifyMoney } from "@/server/shopify/money";

// The cart on Shopify (spec 007, T6). Sources, read 2026-11-27, version 2026-10:
// - https://shopify.dev/docs/storefronts/headless/building-with-the-storefront-api/cart/manage
//   (the id is `<token>?key=<secret>`, never exposed; `checkoutUrl`);
// - the objects `Cart`, `CartCost`, `BaseCartLine`, `CartLineCost`, the union
//   `Merchandise` (only `ProductVariant`), the mutations `cartCreate`,
//   `cartLinesAdd`, `cartLinesUpdate` and `cartLinesRemove`, `CartUserError`,
//   `CartErrorCode`, `CartWarning` and `CartWarningCode`
//   (https://shopify.dev/docs/api/storefront/latest/...);
// - the cart warnings guide: warnings tell of changes Shopify made on its own,
//   and do not stop the mutation;
// - https://shopify.dev/docs/storefronts/headless/building-with-the-storefront-api/in-context:
//   on a cart, `language` keeps applying; `country` gives way to the buyer
//   identity set when the cart is created.
// Every request is `no-store` and carries the buyer's address. The cart id is
// only in this module's input and output, never in the `Cart` it maps to.

/** The page's language and the buyer's address, for every cart request. */
export type CartContext = { locale: Locale; buyerIp?: string };

export type CartResult = { ok: true; cartId: string; cart: Cart } | { ok: false; failure: CartFailure };

export type CheckoutResult = { ok: true; checkoutUrl: string } | { ok: false; failure: CartFailure };

type ShopifyCartLine = {
  id: string;
  quantity: number;
  cost: { amountPerQuantity: ShopifyMoney; compareAtAmountPerQuantity: ShopifyMoney | null; totalAmount: ShopifyMoney };
  merchandise: {
    id: string;
    title: string;
    selectedOptions: { name: string; value: string }[];
    image: ShopifyImage | null;
    product: { title: string; handle: string };
  };
};

type ShopifyCart = {
  id: string;
  totalQuantity: number;
  cost: { subtotalAmount: ShopifyMoney; totalAmount: ShopifyMoney };
  lines: { nodes: ShopifyCartLine[] };
};

type ShopifyUserError = { code: string | null; field: string[] | null };
type ShopifyWarning = { code: string };

type CartPayload = { cart: ShopifyCart | null; userErrors: ShopifyUserError[]; warnings: ShopifyWarning[] };

const CART_FIELDS = `
  id totalQuantity
  cost { subtotalAmount { amount currencyCode } totalAmount { amount currencyCode } }
  lines(first: ${PAGE_SIZE}) {
    nodes {
      id quantity
      cost {
        amountPerQuantity { amount currencyCode }
        compareAtAmountPerQuantity { amount currencyCode }
        totalAmount { amount currencyCode }
      }
      merchandise {
        ... on ProductVariant {
          id title selectedOptions { name value } image { ${IMAGE} } product { title handle }
        }
      }
    }
  }
`;

const PAYLOAD = `cart { ${CART_FIELDS} } userErrors { code field } warnings { code }`;

const CREATE = `mutation CartCreate($input: CartInput!, ${CONTEXT}) ${IN_CONTEXT} {
  cartCreate(input: $input) { ${PAYLOAD} }
}`;

const ADD = `mutation CartLinesAdd($cartId: ID!, $lines: [CartLineInput!]!, ${CONTEXT}) ${IN_CONTEXT} {
  cartLinesAdd(cartId: $cartId, lines: $lines) { ${PAYLOAD} }
}`;

const UPDATE = `mutation CartLinesUpdate($cartId: ID!, $lines: [CartLineUpdateInput!]!, ${CONTEXT}) ${IN_CONTEXT} {
  cartLinesUpdate(cartId: $cartId, lines: $lines) { ${PAYLOAD} }
}`;

const REMOVE = `mutation CartLinesRemove($cartId: ID!, $lineIds: [ID!]!, ${CONTEXT}) ${IN_CONTEXT} {
  cartLinesRemove(cartId: $cartId, lineIds: $lineIds) { ${PAYLOAD} }
}`;

const READ = `query Cart($cartId: ID!, ${CONTEXT}) ${IN_CONTEXT} {
  cart(id: $cartId) { ${CART_FIELDS} }
}`;

const CHECKOUT = `query CartCheckout($cartId: ID!, ${CONTEXT}) ${IN_CONTEXT} {
  cart(id: $cartId) { checkoutUrl }
}`;

// Shopify's single option of a product with no choice.
const NO_CHOICE = { name: "Title", value: "Default Title" };

const TOO_MANY = new Set(["MAXIMUM_EXCEEDED", "CART_TOO_LARGE"]);
const INVALID_ITEM = new Set([
  "INVALID",
  "INVALID_MERCHANDISE_LINE",
  "MERCHANDISE_NOT_APPLICABLE",
  "VARIANT_REQUIRES_SELLING_PLAN",
  "SELLING_PLAN_NOT_APPLICABLE",
  "LESS_THAN",
  "MINIMUM_NOT_MET",
  "INVALID_INCREMENT",
]);

const WARNINGS: Record<string, CartWarning> = {
  MERCHANDISE_NOT_ENOUGH_STOCK: "not-enough-stock",
  MERCHANDISE_OUT_OF_STOCK: "out-of-stock",
  PRODUCT_UNAVAILABLE_IN_BUYER_LOCATION: "unavailable-here",
};

// A user error about the cart itself means the cart is not there: Shopify
// answers so for a cart without its key (cart guide). For an expired cart the
// documentation does not say; the answer is treated the same way.
function failureOf(errors: readonly ShopifyUserError[]): CartFailure {
  if (errors.some((error) => error.field?.includes("cartId"))) return "not-found";
  if (errors.some((error) => error.code !== null && TOO_MANY.has(error.code))) return "too-many";
  if (errors.some((error) => error.code !== null && INVALID_ITEM.has(error.code))) return "invalid-item";
  return "unavailable";
}

function warningsOf(warnings: readonly ShopifyWarning[]): CartWarning[] {
  return [...new Set(warnings.map((warning) => WARNINGS[warning.code] ?? "other"))];
}

function toCartLine(line: ShopifyCartLine): CartLine | null {
  const perUnit = parseMoney(line.cost.amountPerQuantity);
  const total = parseMoney(line.cost.totalAmount);
  // No price before a reduction is `undefined`; one that cannot be read is null.
  const compareAt = line.cost.compareAtAmountPerQuantity
    ? parseMoney(line.cost.compareAtAmountPerQuantity)
    : undefined;
  if (!perUnit || !total || compareAt === null) return null;

  const { merchandise } = line;
  const image = toImage(merchandise.image);
  return {
    id: line.id,
    variantId: merchandise.id,
    productTitle: merchandise.product.title,
    productHandle: merchandise.product.handle,
    variantTitle: merchandise.title,
    options: merchandise.selectedOptions.filter(
      (option) => !(option.name === NO_CHOICE.name && option.value === NO_CHOICE.value),
    ),
    ...(image && { image }),
    quantity: line.quantity,
    cost: { perUnit, ...(compareAt && { compareAtPerUnit: compareAt }), total },
  };
}

// The cart as the pages show it, or null when an amount cannot be read exactly.
function toCart(cart: ShopifyCart, warnings: readonly ShopifyWarning[] = []): Cart | null {
  const subtotal: Money | null = parseMoney(cart.cost.subtotalAmount);
  const total: Money | null = parseMoney(cart.cost.totalAmount);
  const lines = cart.lines.nodes.map(toCartLine);
  if (!subtotal || !total || lines.some((line) => line === null)) return null;

  return {
    lines: lines as CartLine[],
    totalQuantity: cart.totalQuantity,
    subtotal,
    total,
    warnings: warningsOf(warnings),
  };
}

async function request<T>(
  config: ShopifyConfig,
  context: CartContext,
  query: string,
  variables: Record<string, unknown>,
  fetchFn?: FetchFunction,
) {
  return storefrontQuery<T>(
    config,
    {
      query,
      variables: { ...variables, language: LANGUAGE[context.locale], country: COUNTRY },
      cache: "no-store",
      ...(context.buyerIp && { buyerIp: context.buyerIp }),
    },
    fetchFn,
  );
}

function fromCart(cart: ShopifyCart | null, warnings: readonly ShopifyWarning[] = []): CartResult {
  if (!cart) return { ok: false, failure: "not-found" };
  const mapped = toCart(cart, warnings);
  if (!mapped) return { ok: false, failure: "unavailable" };
  return { ok: true, cartId: cart.id, cart: mapped };
}

async function mutate(
  what: string,
  config: ShopifyConfig,
  context: CartContext,
  query: string,
  variables: Record<string, unknown>,
  fetchFn?: FetchFunction,
): Promise<CartResult> {
  const result = await request<Record<string, CartPayload | null>>(config, context, query, variables, fetchFn);
  if (!result.ok) {
    console.error(`Shopify: ${what} failed (${result.error.kind}).`);
    return { ok: false, failure: "unavailable" };
  }
  const payload = Object.values(result.data)[0];
  if (!payload) return { ok: false, failure: "unavailable" };
  if (payload.userErrors.length > 0) return { ok: false, failure: failureOf(payload.userErrors) };
  return fromCart(payload.cart, payload.warnings);
}

/** A new cart for a buyer in Portugal, in the page's language, with its first lines. */
export function createCart(
  config: ShopifyConfig,
  context: CartContext,
  lines: readonly { variantId: string; quantity: number }[],
  fetchFn?: FetchFunction,
): Promise<CartResult> {
  const input = {
    lines: lines.map(({ variantId, quantity }) => ({ merchandiseId: variantId, quantity })),
    buyerIdentity: { countryCode: COUNTRY },
  };
  return mutate("creating a cart", config, context, CREATE, { input }, fetchFn);
}

export function addCartLines(
  config: ShopifyConfig,
  context: CartContext,
  cartId: string,
  lines: readonly { variantId: string; quantity: number }[],
  fetchFn?: FetchFunction,
): Promise<CartResult> {
  const input = lines.map(({ variantId, quantity }) => ({ merchandiseId: variantId, quantity }));
  return mutate("adding to the cart", config, context, ADD, { cartId, lines: input }, fetchFn);
}

export function updateCartLines(
  config: ShopifyConfig,
  context: CartContext,
  cartId: string,
  lines: readonly { lineId: string; quantity: number }[],
  fetchFn?: FetchFunction,
): Promise<CartResult> {
  const input = lines.map(({ lineId, quantity }) => ({ id: lineId, quantity }));
  return mutate("changing the cart", config, context, UPDATE, { cartId, lines: input }, fetchFn);
}

export function removeCartLines(
  config: ShopifyConfig,
  context: CartContext,
  cartId: string,
  lineIds: readonly string[],
  fetchFn?: FetchFunction,
): Promise<CartResult> {
  return mutate("removing from the cart", config, context, REMOVE, { cartId, lineIds }, fetchFn);
}

export async function readCart(
  config: ShopifyConfig,
  context: CartContext,
  cartId: string,
  fetchFn?: FetchFunction,
): Promise<CartResult> {
  const result = await request<{ cart: ShopifyCart | null }>(config, context, READ, { cartId }, fetchFn);
  if (!result.ok) {
    console.error(`Shopify: reading the cart failed (${result.error.kind}).`);
    return { ok: false, failure: "unavailable" };
  }
  return fromCart(result.data.cart);
}

/** A fresh `checkoutUrl`, asked for when the buyer goes to checkout (cart guide). */
export async function readCheckoutUrl(
  config: ShopifyConfig,
  context: CartContext,
  cartId: string,
  fetchFn?: FetchFunction,
): Promise<CheckoutResult> {
  const result = await request<{ cart: { checkoutUrl: string } | null }>(config, context, CHECKOUT, { cartId }, fetchFn);
  if (!result.ok) {
    console.error(`Shopify: reading the checkout address failed (${result.error.kind}).`);
    return { ok: false, failure: "unavailable" };
  }
  if (!result.data.cart) return { ok: false, failure: "not-found" };
  // The buyer is sent there: only a secure address.
  const { checkoutUrl } = result.data.cart;
  if (!URL.canParse(checkoutUrl) || new URL(checkoutUrl).protocol !== "https:") {
    return { ok: false, failure: "unavailable" };
  }
  return { ok: true, checkoutUrl };
}
