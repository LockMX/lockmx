import "server-only";
import { headers } from "next/headers";
import type { Locale } from "@/lib/i18n/config";
import type { Cart, CartFailure } from "@/lib/shop/cart";
import { exampleCart } from "@/server/shop/example-cart";
import { readCartSession } from "@/server/shop/cart-session";
import { readCart, type CartContext } from "@/server/shopify/cart";
import { getShopifyConfig } from "@/server/shopify/config";
import { buyerIp } from "@/server/site/buyer-ip";

// The cart the cookie names, for the cart page and the header's count (spec
// 007, T7 and T9). Reading it never writes the cookie: that is the actions'.

export type CurrentCart = { ok: true; cart: Cart | null } | { ok: false; failure: CartFailure };

/** The page's language and the buyer's address, for a request made for the buyer. */
export async function cartContext(locale: Locale): Promise<CartContext> {
  const address = buyerIp(await headers());
  return { locale, ...(address && { buyerIp: address }) };
}

/** The visitor's cart; null when there is none, or Shopify no longer has it. */
export async function readCurrentCart(locale: Locale): Promise<CurrentCart> {
  const config = getShopifyConfig();
  const session = await readCartSession(config !== null);

  if (session.kind === "example") return { ok: true, cart: exampleCart(locale, session.lines) };
  if (session.kind === "none" || !config) return { ok: true, cart: null };

  const result = await readCart(config, await cartContext(locale), session.cartId);
  if (result.ok) return { ok: true, cart: result.cart };
  return result.failure === "not-found" ? { ok: true, cart: null } : { ok: false, failure: result.failure };
}
