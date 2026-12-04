# Checklists

Per-module procedures, written from what was actually done in this project, to serve as a base for future projects. Each checklist must allow repeating the module without consulting anything else.

A checklist is created or updated when the module is finished, not before. All new checklists are written in English.

## Planned modules

Analytics (spec 008, T8, waits for the client).

## Files

- `00-foundation.md`: technical foundation (pnpm monorepo, typecheck, unit tests, commit convention, CI).
- `01-i18n.md`: internationalization with PT-PT and EN (locale in the URL, negotiation, dictionaries, switcher, lint rule).
- `02-design-system.md`: design system (tokens as the only Tailwind theme, contrast and theme guards, fonts, brand assets, component conventions, test strategy and doubles, browser check).
- `03-public-site.md`: public site (Playwright in three engines and CI, site address and page metadata, shell with skip link, header menu and footer, not-found and error pages, sitemap and robots, landing page, placeholder legal pages, motion and footer (spec 006)). The company page is still to come; the cookie policy is in `06-cookie-consent.md`.
- `03a-policy-texts.md`: the policy texts (privacy, cookies, terms, returns): where they live, how to change them, and how to import and translate a new one, with `policy-texts-import.py`, the converter from a Termly HTML export.
- `04-shop-home.md`: shop home connected to Shopify (product shapes and example data, featured products carousel, listings and filters, Storefront API client, sections from the store's menu, search suggestions and their rate limit). The check of supplier products through Collective is still to come.
- `05-product-pages.md`: product pages and the cart (product address and panel, product view, photo viewer, Shopify cart client, cart actions and cookie, buying controls, cart page and header count, quote email, the shop in the sitemap). The bikes a product fits wait for the supplier; the checkout's language waits for the store's password to be removed.
- `06-cookie-consent.md`: cookie consent and the cookie policy (the consent model and its cookie, the cart cookie following the choice, the banner, the footer's "Cookie settings", the policy page built from the list of cookies, the end-to-end fixture). Google Analytics waits for the client.

## Template

```md
# Checklist: <module>

## Prerequisites
## Steps
Each step with the exact command or file and the expected result.
## Common errors
## Verification
How to confirm the module is correct.
```
