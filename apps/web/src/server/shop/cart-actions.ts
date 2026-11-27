"use server";

// Sources (bundled Next.js docs): 01-app/02-guides/server-actions.md,
// "Security": an action is a POST anyone can send, so each one checks its
// input and takes only ids and a quantity; and "A single response carries data
// and UI": setting the cookie re-renders the page, so it is set only when the
// cart it names changes. 01-app/03-api-reference/04-functions/redirect.md:
// `redirect` in a Server Action sends the browser to the address.
import { redirect } from "next/navigation";
import { isLocale, type Locale } from "@/lib/i18n/config";
import { MAX_LINE_QUANTITY, type Cart, type CartFailure } from "@/lib/shop/cart";
import {
  parseExampleVariantId,
  parseLineId,
  parseQuantity,
  parseShopifyVariantId,
} from "@/lib/shop/cart-input";
import { exampleCheckoutPath, localizedPath } from "@/lib/site/public-paths";
import { forgetCart, readCartSession, saveExampleCart, saveShopifyCart } from "@/server/shop/cart-session";
import { cartContext } from "@/server/shop/current-cart";
import {
  addExampleLine,
  exampleCart,
  removeExampleLine,
  updateExampleLine,
  type ExampleLine,
} from "@/server/shop/example-cart";
import {
  addCartLines,
  createCart,
  readCart,
  readCheckoutUrl,
  removeCartLines,
  updateCartLines,
  type CartResult,
} from "@/server/shopify/cart";
import { getShopifyConfig, type ShopifyConfig } from "@/server/shopify/config";

// The cart actions (spec 007, T7). Each checks its input before any call to
// Shopify, never takes a price or a total, and answers with the cart as the
// pages show it, without its id.

export type CartActionResult = { ok: true; cart: Cart } | { ok: false; failure: CartFailure };

const INVALID: CartActionResult = { ok: false, failure: "invalid-item" };

function answer(result: CartResult): CartActionResult {
  return result.ok ? { ok: true, cart: result.cart } : { ok: false, failure: result.failure };
}

async function saveExample(locale: Locale, lines: ExampleLine[]): Promise<CartActionResult> {
  await saveExampleCart(lines);
  return { ok: true, cart: exampleCart(locale, lines) };
}

async function exampleLines(): Promise<ExampleLine[]> {
  const session = await readCartSession(false);
  return session.kind === "example" ? session.lines : [];
}

// A cart Shopify no longer has is forgotten, so the next addition starts one.
async function forgottenIfGone(result: CartResult): Promise<CartActionResult> {
  if (!result.ok && result.failure === "not-found") await forgetCart();
  return answer(result);
}

async function addToShopifyCart(
  config: ShopifyConfig,
  locale: Locale,
  variantId: string,
  quantity: number,
): Promise<CartActionResult> {
  const context = await cartContext(locale);
  const session = await readCartSession(true);

  if (session.kind === "shopify") {
    const current = await readCart(config, context, session.cartId);
    if (current.ok) {
      const held = current.cart.lines.find((line) => line.variantId === variantId)?.quantity ?? 0;
      if (held + quantity > MAX_LINE_QUANTITY) return { ok: false, failure: "too-many" };
      const added = await addCartLines(config, context, session.cartId, [{ variantId, quantity }]);
      if (added.ok || added.failure !== "not-found") return answer(added);
    } else if (current.failure !== "not-found") {
      return answer(current);
    }
  }

  // No cart yet, or an expired one: a new cart starts with this line.
  const created = await createCart(config, context, [{ variantId, quantity }]);
  if (created.ok) await saveShopifyCart(created.cartId);
  return answer(created);
}

/** Adds a quantity of a variant to the visitor's cart, starting one if needed. */
export async function addToCart(locale: unknown, variantId: unknown, quantity: unknown): Promise<CartActionResult> {
  const count = parseQuantity(quantity);
  if (typeof locale !== "string" || !isLocale(locale) || count === null) return INVALID;

  const config = getShopifyConfig();
  if (!config) {
    const id = parseExampleVariantId(variantId);
    if (!id) return INVALID;
    const change = addExampleLine(await exampleLines(), id, count);
    return change.ok ? saveExample(locale, change.lines) : change;
  }

  const id = parseShopifyVariantId(variantId);
  return id ? addToShopifyCart(config, locale, id, count) : INVALID;
}

/** The new quantity of one line of the visitor's cart. */
export async function updateLine(locale: unknown, lineId: unknown, quantity: unknown): Promise<CartActionResult> {
  const id = parseLineId(lineId);
  const count = parseQuantity(quantity);
  if (typeof locale !== "string" || !isLocale(locale) || !id || count === null) return INVALID;

  const config = getShopifyConfig();
  if (!config) {
    const change = updateExampleLine(await exampleLines(), id, count);
    return change.ok ? saveExample(locale, change.lines) : change;
  }

  const session = await readCartSession(true);
  if (session.kind !== "shopify") return { ok: false, failure: "not-found" };
  const context = await cartContext(locale);
  return forgottenIfGone(await updateCartLines(config, context, session.cartId, [{ lineId: id, quantity: count }]));
}

/** Takes one line out of the visitor's cart. */
export async function removeLine(locale: unknown, lineId: unknown): Promise<CartActionResult> {
  const id = parseLineId(lineId);
  if (typeof locale !== "string" || !isLocale(locale) || !id) return INVALID;

  const config = getShopifyConfig();
  if (!config) return saveExample(locale, removeExampleLine(await exampleLines(), id));

  const session = await readCartSession(true);
  if (session.kind !== "shopify") return { ok: false, failure: "not-found" };
  const context = await cartContext(locale);
  return forgottenIfGone(await removeCartLines(config, context, session.cartId, [id]));
}

/**
 * Sends the visitor to Shopify's checkout, at an address asked for now (the
 * cart guide: it can go stale). Without the store, to the page that says the
 * cart is an example. Answers only when it cannot.
 */
export async function goToCheckout(locale: unknown): Promise<CartActionResult> {
  if (typeof locale !== "string" || !isLocale(locale)) return INVALID;

  const config = getShopifyConfig();
  if (!config) {
    if ((await exampleLines()).length === 0) return { ok: false, failure: "not-found" };
    redirect(localizedPath(locale, exampleCheckoutPath));
  }

  const session = await readCartSession(true);
  if (session.kind !== "shopify") return { ok: false, failure: "not-found" };
  const checkout = await readCheckoutUrl(config, await cartContext(locale), session.cartId);
  if (!checkout.ok) {
    if (checkout.failure === "not-found") await forgetCart();
    return checkout;
  }
  redirect(checkout.checkoutUrl);
}
