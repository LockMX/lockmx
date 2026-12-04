# Cookies

The cookies the site sets, for the cookie consent (ADR 0017, spec 008) and the cookie policy. A technical record, not legal advice.

## Inventory

| Name | Set by | Holds | Attributes | Lifetime | Purpose |
|---|---|---|---|---|---|
| `lockmx_consent` | the cookie banner, in the browser (`apps/web/src/lib/consent/consent-browser.ts`), only when the visitor makes a choice | the consent version, one flag per purpose and the day of the choice, for example `1.1.20261204` (`apps/web/src/lib/consent/consent.ts`) | `Secure` only over `https:`, `SameSite=Lax`, path `/`; not `HttpOnly`, as the browser writes it | 184 days; a choice 6 calendar months old or older, or of another version, counts as no choice | keeps the visitor's choice, so the banner does not ask on every page (necessary; EDPB cookie banner taskforce, paragraph 30) |
| `lockmx_cart` | the cart actions (`apps/web/src/server/shop/cart-session.ts`), only when the visitor adds to the cart; rewritten by `applyCartConsent` (`apps/web/src/server/shop/consent-actions.ts`) when the visitor changes the choice | the id of the visitor's Shopify cart; without the store, the example lines (variant ids and quantities) | `HttpOnly`, `Secure` (not on `localhost` itself), `SameSite=Lax`, path `/` | the browser session; 30 days only when the visitor chose "Remember the cart" | keeps the cart the visitor filled (spec 007, decision 17; ADR 0017) |

No other cookie is set by this site's code. The list in `apps/web/src/lib/consent/cookies.ts` holds the same cookies; the cookie policy (`/cookies`) builds its table from it, and a test fails if a `*_COOKIE` constant of the code is missing from it. The language is in the address, not in a cookie (ADR 0008). Shopify's checkout, on Shopify's domain, sets its own cookies, outside this inventory.

## Open

- Google Analytics 4 (`_ga`, `_ga_<id>`, 2 years) joins this inventory with spec 008, T8, which waits for the client's GA4 property.
- Shopify's checkout and its Customer Privacy API, the proof of consent without a server record, and the privacy policy's mention of cookies: spec 008, open points 1 to 3, for the legal review (`../runbooks/launch.md`).
