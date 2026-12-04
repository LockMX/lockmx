# Checklist: cookie consent and the cookie policy

Repeats what spec 008 (`../specs/008-cookie-consent.md`) built: a banner that asks before any cookie that needs consent, the choice kept in a cookie for 6 months, the cart cookie that follows the choice, a footer button that reopens the banner, and the cookie policy page built from the list of cookies the code sets. Decision: `../decisions/0017-cookie-consent.md`. Inventory: `../compliance/cookies.md`.

**Not finished:** Google Analytics 4 (T8 of the spec) waits for the client's GA4 property. The policy text is the team's draft, waiting for the owner's edits and the legal review (`../runbooks/launch.md`). Real Safari was not tested: it needs a Mac or an iPhone.

All paths are inside `apps/web/` unless they start with `docs/`.

## Prerequisites

- The public site and its footer (`03-public-site.md`), the policy texts as data (`03a-policy-texts.md`) and the cart cookie (`05-product-pages.md`).
- The purposes and the lifetimes decided with the owner (spec 008, "Decisions taken with the owner"). No third-party consent tool.

## Steps

1. **The consent model (T1).** `src/lib/consent/consent.ts`, plain TypeScript with no browser or server API: the purposes asked for (`CONSENT_PURPOSES`, Necessary is always on and not stored), `CONSENT_VERSION`, `CONSENT_COOKIE` and its attributes (path `/`, `SameSite=Lax`, 184 days). `encodeConsent(choice, now)` writes `<version>.<flags>.<YYYYMMDD>` (UTC), for example `1.1.20261204`. `parseConsent(value, now)` accepts only that exact shape, the current version, a real date not in the future and fewer than 6 whole calendar months old; anything else is `null`, "no choice". Both take the date as an argument, so tests do not depend on the clock.
2. **The cart cookie follows the choice (T2).** `cartCookieOptions(host, rememberCart)` in `src/server/shop/cart-session.ts`: no `maxAge` (a session cookie) without consent, 30 days with it; not `Secure` only on localhost itself. Every write reads `lockmx_consent` through `parseConsent`. `applyCartConsent()` (`src/server/shop/consent-actions.ts`, `"use server"`, no input) rewrites an existing `lockmx_cart` with the life the choice gives, and sets nothing without a cart. As a Server Action it carries `next-action`, so ADR 0016's firewall rule counts it.
3. **The banner (T3).** `src/components/site/cookie-consent.tsx`, a client component in the marketing layout, right after the skip link (early in the tab order, shown at the bottom of the screen). A `<section>` named by its heading, not a dialog: it covers no page and traps no focus. It reads the cookie in an effect after hydration, so the pages stay static. First layer: text, a link to `/cookies`, and "Aceitar todos", "Recusar todos" and "Escolher" with the same `Button` variant. Second layer: one `Switch` per purpose with its description (`aria-describedby`), Necessary on and disabled, and "Guardar escolha". Saving writes the cookie (`src/lib/consent/consent-browser.ts`, `Secure` only over `https:`), closes the region, gives the focus back to where it came from, and calls `applyCartConsent`, ignoring a failure. Its layer is `--z-dialog`: above the product's buy bar (`--z-overlay`), below a native modal (top layer) and toasts. Text: the `cookieConsent` group of the dictionaries.
4. **The end-to-end fixture (T3).** `e2e/fixtures.ts` extends Playwright's `context` with a valid `lockmx_consent` (refused). Every spec imports `test` and `expect` from `./fixtures`, except `cookie-consent.spec.ts`. The fixture's callback is not named `use`, which the React hooks lint rule takes for React's.
5. **Cookie settings (T4).** `src/lib/consent/cookie-settings.ts`, a browser event like `cart-count.ts`. `src/components/site/cookie-settings-button.tsx`, a `button` styled as the footer's legal links, in the legal column of `site-footer.tsx` (`footer.cookieSettings`). The banner listens and opens on the second layer with the saved choice, focusing the first switch that can change. Withdrawing takes the same steps as giving consent from there.
6. **The policy page (T5).** `src/lib/consent/cookies.ts` lists each cookie: name, purpose, provider, first party, lifetime. Its test scans `src/` for `export const *_COOKIE = "..."` and fails when a constant is not in the list. `src/server/site/policies/cookie-table.ts` builds the table in each language; `cookie-policy.en.ts` and `cookie-policy.pt.ts` place it among the prose (same block structure, a test checks it). `/cookies` renders it like the other policies, is indexed, and `cookiePolicyPath` is in `publicPaths`, so in the sitemap. Shopify's privacy and cookie policies are linked, both read on 2026-12-04.
7. **End-to-end tests (T6).** `e2e/cookie-consent.spec.ts`, without the fixture: the first visit sets no cookie; "Recusar todos" gives a session cart (`expires` -1); "Escolher" with the cart switched on gives about 30 days; the footer button turns an existing 30-day cart into a session cookie; the keyboard reaches and uses the banner.

## Common errors

- `Invalid Chai property: toBeInTheDocument`: the project has no jest-dom. Use `toBeNull`, `checked`, `disabled` and `document.activeElement`.
- A saved choice shows as "no choice" on the server: the browser wrote a value the parser does not accept. Write it only through `encodeConsent`.
- The cookie is not kept in WebKit over `http://localhost`: a `Secure` cookie. Add `Secure` only over `https:`.
- The banner's buttons cannot be clicked on a product page on a narrow screen: the buy bar is above it. The banner's layer is `--z-dialog`. The "added" toast stays above it by design; a test opens the settings from another page.
- A keyboard user crosses the whole page to reach the banner: it was rendered after the footer. Render it right after the skip link.
- Existing end-to-end tests fail because the banner covers buttons: they do not import `./fixtures`.

## Verification

| Check | Expected |
|---|---|
| `/pt` in a new browser profile | The banner shows; no `lockmx_consent` or `lockmx_cart` cookie |
| "Recusar todos", then add a product | `lockmx_consent` = `1.0.<today>`; `lockmx_cart` with no `Max-Age` or `Expires` |
| "Escolher", "Lembrar o carrinho", "Guardar escolha", then add a product | `lockmx_cart` expires in 30 days |
| "Definições de cookies" in the footer | The banner on its second layer, the saved choice switched on |
| Switch the cart off and save | `lockmx_cart` becomes a session cookie at once |
| `/pt/cookies` and `/en/cookies` | The policy, a row for each cookie, indexed, in the sitemap |
| `pnpm test`, `pnpm test:e2e` | Pass, with `cookie-consent.spec.ts` in the three engines and on mobile |
