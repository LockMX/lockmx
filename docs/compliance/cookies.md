# Cookies

The cookies the site sets, for the cookie consent (ADR 0017, spec 008) and the cookie policy. A technical record, not legal advice.

## Inventory

| Name | Set by | Holds | Attributes | Lifetime | Purpose |
|---|---|---|---|---|---|
| `lockmx_cart` | the cart actions (`apps/web/src/server/shop/cart-session.ts`), only when the visitor adds to the cart | the id of the visitor's Shopify cart; without the store, the example lines (variant ids and quantities) | `HttpOnly`, `Secure` (not on `localhost` itself), `SameSite=Lax`, path `/` | 30 days | keeps the cart the visitor filled (spec 007, decision 17) |

No other cookie is set by this site's code. The language is in the address, not in a cookie (ADR 0008). Shopify's checkout, on Shopify's domain, sets its own cookies, outside this inventory.

## Open

- Decided by ADR 0017 (`../decisions/0017-cookie-consent.md`), not yet built: `lockmx_cart` is exempt only as a session cookie (WP194), and lasts 30 days only with the visitor's consent; the choice is kept in a new cookie, `lockmx_consent`, for 6 months. Spec 008 builds it (T2, T3) and updates this inventory (T7). Until then the table above describes the code as it is.
