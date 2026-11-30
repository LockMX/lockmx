# Cookies

The cookies the site sets, for the cookie consent decision (open in `../../AGENTS.md`) and the cookie policy. A technical record, not legal advice.

## Inventory

| Name | Set by | Holds | Attributes | Lifetime | Purpose |
|---|---|---|---|---|---|
| `lockmx_cart` | the cart actions (`apps/web/src/server/shop/cart-session.ts`), only when the visitor adds to the cart | the id of the visitor's Shopify cart; without the store, the example lines (variant ids and quantities) | `HttpOnly`, `Secure` (not on `localhost` itself), `SameSite=Lax`, path `/` | 30 days | keeps the cart the visitor filled (spec 007, decision 17) |

No other cookie is set by this site's code. The language is in the address, not in a cookie (ADR 0008). Shopify's checkout, on Shopify's domain, sets its own cookies, outside this inventory.

## Open

- Whether `lockmx_cart` is exempt from consent as strictly necessary for a service the visitor asked for is **not verified** against the Portuguese law and the regulator's guidance. It waits for the cookie consent decision (spec 007, open point 6). Nothing here is to be read as that answer.
- The cookie consent decision itself (spec 007, open point 6). Direction set by the owner on 2026-11-30: the owner writes the cookie policy, and the consent banner is built in this project, with no third-party tool. An ADR and a spec come before building it.
