// Every cookie the site sets (spec 008, decision 12). The cookie policy builds
// its table from this list, and a test checks it against the `*_COOKIE`
// constants of the code, so a new cookie cannot reach the site unlisted.

export type SiteCookie = {
  name: string;
  /** What it is for; the policy says it in each language. */
  purpose: "consent-choice" | "cart";
  provider: "LockMX";
  party: "first";
  lifetime: "six-months" | "session-or-30-days";
};

export const siteCookies: readonly SiteCookie[] = [
  // `CONSENT_COOKIE` (consent.ts): 184 days, the longest six months.
  { name: "lockmx_consent", purpose: "consent-choice", provider: "LockMX", party: "first", lifetime: "six-months" },
  // `CART_COOKIE` (server/shop/cart-session.ts): 30 days only with consent.
  { name: "lockmx_cart", purpose: "cart", provider: "LockMX", party: "first", lifetime: "session-or-30-days" },
];
