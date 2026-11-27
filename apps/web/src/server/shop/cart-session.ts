import "server-only";
// Source: 01-app/03-api-reference/04-functions/cookies.md (bundled Next.js
// docs): a cookie is set only in a Server Function or a Route Handler, and
// setting it in a Server Action re-renders the current page.
import { cookies, headers } from "next/headers";
import { decodeExampleLines, encodeExampleLines, type ExampleLine } from "@/server/shop/example-cart";

// The cart cookie (spec 007, decision 17): only the cart id, or, without the
// store, the example lines; `HttpOnly`, `Secure` and `SameSite=Lax`, for 30
// days. Whether it is exempt from consent waits for the cookie decision (open
// point 6).

export const CART_COOKIE = "lockmx_cart";

export const CART_COOKIE_OPTIONS = {
  httpOnly: true,
  secure: true,
  sameSite: "lax",
  path: "/",
  maxAge: 60 * 60 * 24 * 30,
} as const;

// A request to the machine itself, over plain HTTP: a local run and the
// end-to-end tests. WebKit does not keep a `Secure` cookie set over
// `http://localhost` (Playwright's WebKit, 2026-11-27), where Chromium and
// Firefox do; every other address keeps it `Secure`.
const LOCAL_HOST = /^(localhost|127\.0\.0\.1)(:\d+)?$/;

/** Decision 17's options; not `Secure` only for a request to localhost itself. */
export function cartCookieOptions(host: string | null) {
  return host !== null && LOCAL_HOST.test(host) ? { ...CART_COOKIE_OPTIONS, secure: false } : CART_COOKIE_OPTIONS;
}

async function options() {
  return cartCookieOptions((await headers()).get("host"));
}

const EXAMPLE_PREFIX = "example:";

// `<token>?key=<secret>` (Shopify's cart guide); bounded, without spaces.
const SHOPIFY_CART_ID = /^gid:\/\/shopify\/Cart\/[^\s?]{1,200}\?key=[^\s&]{1,200}$/;

export type CartSession =
  | { kind: "shopify"; cartId: string }
  | { kind: "example"; lines: ExampleLine[] }
  | { kind: "none" };

/**
 * The cart a cookie value names. A value of the other kind (the store was
 * connected or disconnected since) or one this site did not write is no cart.
 */
export function decodeCartSession(value: string | undefined, connected: boolean): CartSession {
  if (!value) return { kind: "none" };
  if (connected) return SHOPIFY_CART_ID.test(value) ? { kind: "shopify", cartId: value } : { kind: "none" };
  if (!value.startsWith(EXAMPLE_PREFIX)) return { kind: "none" };
  const lines = decodeExampleLines(value.slice(EXAMPLE_PREFIX.length));
  return lines ? { kind: "example", lines } : { kind: "none" };
}

export async function readCartSession(connected: boolean): Promise<CartSession> {
  return decodeCartSession((await cookies()).get(CART_COOKIE)?.value, connected);
}

export async function saveShopifyCart(cartId: string): Promise<void> {
  (await cookies()).set(CART_COOKIE, cartId, await options());
}

export async function saveExampleCart(lines: readonly ExampleLine[]): Promise<void> {
  (await cookies()).set(CART_COOKIE, `${EXAMPLE_PREFIX}${encodeExampleLines(lines)}`, await options());
}

export async function forgetCart(): Promise<void> {
  (await cookies()).delete(CART_COOKIE);
}
