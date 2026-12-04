"use server";

// Source: 01-app/03-api-reference/04-functions/cookies.md (bundled Next.js
// docs): a cookie is set only in a Server Function, and setting it re-renders
// the current page in the same round trip.
import { applyConsentToCart } from "@/server/shop/cart-session";

/**
 * Called by the banner after it writes the visitor's choice (spec 008,
 * decision 9): `lockmx_cart` is `HttpOnly`, so only the server can change its
 * life. It takes no input; the choice is read from the request's cookie.
 */
export async function applyCartConsent(): Promise<void> {
  await applyConsentToCart();
}
