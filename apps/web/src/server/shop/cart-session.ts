import "server-only";
// Source: 01-app/03-api-reference/04-functions/cookies.md (bundled Next.js
// docs): a cookie is set only in a Server Function or a Route Handler, and
// setting it in a Server Action re-renders the current page.
import { cookies, headers } from "next/headers";
import { CONSENT_COOKIE, parseConsent } from "@/lib/consent/consent";
import { decodeExampleLines, encodeExampleLines, type ExampleLine } from "@/server/shop/example-cart";

// The cart cookie (spec 007, decision 17): only the cart id, or, without the
// store, the example lines; `HttpOnly`, `Secure` and `SameSite=Lax`. It lasts
// the browser session, or 30 days when the visitor chose to remember the cart
// (spec 008, decisions 4 and 9; ADR 0017).

export const CART_COOKIE = "lockmx_cart";

/** The session cookie: no `Max-Age`, so the browser drops it on closing. */
export const CART_COOKIE_OPTIONS = {
  httpOnly: true,
  secure: true,
  sameSite: "lax",
  path: "/",
} as const;

const REMEMBERED_MAX_AGE = 60 * 60 * 24 * 30;

// A request to the machine itself, over plain HTTP: a local run and the
// end-to-end tests. WebKit does not keep a `Secure` cookie set over
// `http://localhost` (Playwright's WebKit, 2026-11-27), where Chromium and
// Firefox do; every other address keeps it `Secure`.
const LOCAL_HOST = /^(localhost|127\.0\.0\.1)(:\d+)?$/;

/**
 * The cookie's options: 30 days only when the visitor chose to remember the
 * cart; not `Secure` only for a request to localhost itself.
 */
export function cartCookieOptions(host: string | null, rememberCart: boolean) {
  const local = host !== null && LOCAL_HOST.test(host);
  return {
    ...CART_COOKIE_OPTIONS,
    ...(local && { secure: false }),
    ...(rememberCart && { maxAge: REMEMBERED_MAX_AGE }),
  };
}

// The choice comes from the visitor's own cookie, so only `parseConsent`'s
// strict reading of it counts; anything else is a session cookie.
async function options() {
  const consent = parseConsent((await cookies()).get(CONSENT_COOKIE)?.value, new Date());
  return cartCookieOptions((await headers()).get("host"), consent?.cart ?? false);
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

/** Rewrites an existing cart cookie with the life the current choice gives. */
export async function applyConsentToCart(): Promise<void> {
  const value = (await cookies()).get(CART_COOKIE)?.value;
  if (value) (await cookies()).set(CART_COOKIE, value, await options());
}

export async function forgetCart(): Promise<void> {
  (await cookies()).delete(CART_COOKIE);
}
