# Checklist: product pages and the cart

Repeats what spec 007 (`../specs/007-product-pages.md`) built: a page per product, the panel that opens it over the page it was clicked on, the product view with its photo viewer and buying controls, the cart on Shopify with its cookie, Server Actions and page, the quote email for a vehicle not made yet, and the shop in the sitemap. Decisions: `../decisions/0014-shopify-headless-commerce.md`. How the store is set up: `../integrations/shopify-setup.md`.

**Not finished:** T13 of the spec (the bikes a product fits) waits for the supplier. The cart was tested against the store on 2026-11-30, but the store is password-protected, so the checkout went to its password page and the checkout's language is not verified (`../integrations/shopify-setup.md`). Real Safari was not tested: it needs a Mac or an iPhone (Safari for Windows ended at 5.1.7).

All paths are inside `apps/web/` unless they start with `docs/`.

## Prerequisites

- The shop home connected to Shopify (`04-shop-home.md`).
- On the Headless storefront, besides the scopes of `04-shop-home.md`: `unauthenticated_read_checkouts` and `unauthenticated_write_checkouts` (the cart).
- The product metafields of decisions 12 and 14 created in the admin (`../integrations/shopify-setup.md`, "Products"): `lockmx.made_to_measure`, `lockmx.highlights`, `lockmx.specifications`.

## Steps

1. **Address and panel route (T1).** `src/app/[lang]/(marketing)/products/[handle]/page.tsx` is the full page. The slot `@modal` holds `default.tsx` (null), a catch-all page (null) and the intercepting page `(.)products/[handle]/page.tsx`; the layout renders the slot beside `children`. `(.)` counts route segments: neither the group nor the slot is one. A reload or a shared link shows the full page, by design.
2. **Product data (T2).** `src/server/shopify/product.ts` reads `product(handle:)` with `descriptionHtml`, options, variants, SEO and `metafields(identifiers:)` (null entries for missing ones). `src/server/shopify/description.ts` turns the merchant's HTML into blocks through an allow-list; the HTML never reaches the page. `src/server/shop/product-page.ts` (`getProduct`, in `React.cache`) reads the store or the example catalogue.
3. **Product view (T3).** `src/components/site/product-view.tsx`: the mosaic on the left, the buying column on the right (`lg:sticky lg:top-header`), the details below. Metadata only on the full page: a page in a slot does not change it on a navigation.
4. **Panel (T4).** `src/components/site/product-panel.tsx` on the native `<dialog>`, opened with `showModal()` in a layout effect, every way out through `router.back()`. The card's photo morphs into the panel (`ViewTransition` with `share`), outside the Safari engine (`lib/site/browser-engine.ts`), where the panel rises in. A card takes its name only from the frame after it appears (`useSettled`), and gives it up while its product is open (`open-product.tsx`, from the slot's segments).
5. **Photo viewer (T5).** `src/components/site/product-photo-viewer.tsx`, a native modal dialog over the mosaic, the photo shown held by the mosaic. Each mosaic photo has a name of its own (`useId`); the one in the viewer gives it up while open, so it morphs both ways. Escape in the viewer is prevented and stopped, so the panel stays. The magnifier is CSS inside `(hover: hover) and (pointer: fine)`.
6. **Cart client (T6).** `src/server/shopify/client.ts` takes `cache: "no-store"` and `buyerIp` per request. `src/server/shopify/cart.ts` creates, adds, updates, removes, reads and asks for `checkoutUrl`, with `@inContext(language:)` and `buyerIdentity.countryCode` PT; it maps to a `Cart` with no id (`src/lib/shop/cart.ts`) and closed sets of failures and warnings. The buyer's address is Vercel's `x-forwarded-for` (`src/server/site/buyer-ip.ts`).
7. **Actions and cookie (T7).** `src/server/shop/cart-actions.ts` (`"use server"`): each action takes the page's language and only ids and a quantity, checked by `src/lib/shop/cart-input.ts` before any call. `src/server/shop/cart-session.ts` is the only reader and writer of `lockmx_cart` (`HttpOnly`, `Secure`, `SameSite=Lax`; for the session, or 30 days with the visitor's consent since spec 008), written only when the cart it names changes. `src/server/shop/example-cart.ts` keeps the example lines in the same cookie. `GET /api/cart/count` answers `{ count }`, `no-store`. The cookie and its consent status: `docs/compliance/cookies.md`. Rate limit: the actions (header `next-action`) and `/api/cart/count` are added with OR to ADR 0016's firewall rule, action Deny (403), one counter per address (checked on 2026-12-01); it cannot be tested locally or in CI.
8. **Buying controls (T8).** `src/components/site/product-buy.tsx`: the choice (`Radio`, card variant), price and stock following it, `QuantityStepper` with `hideDecreaseAtMin`, "Adicionar ao carrinho" with its reason when disabled, a toast in its own `Toaster` (the page behind a modal is inert), a bar at the bottom below 1024 px. The payment row is the owner's list in the dictionaries (`shop.paymentMethods`), shown with or without the store: `Shop.paymentSettings` names only cards and wallets. A warning of the store on an addition (less stock than asked) is shown in the toast. A made-to-measure product shows the no-withdrawal notice (`productPage.buy.noWithdrawal`) before the quantity and the button. The header's count (`use-cart-count.ts`) is fetched after load and updated by a browser event (`lib/site/cart-count.ts`).
9. **Cart page (T9).** `src/app/[lang]/(marketing)/cart/page.tsx` with `src/components/site/cart-view.tsx` (`CartLine`, quantity sent 400 ms after the last change). Without the store, checkout leads to `cart/example-checkout`.
10. **Quote (T10).** `src/components/site/product-quote.tsx` with `src/lib/shop/quote-email.ts`: a `mailto:` address, encoded, to the contact address, with the text shown to copy.
11. **Sitemap (T11).** `src/app/sitemap.ts` adds `src/server/shop/sitemap-entries.ts`: the shop, its sections and its products from the store; none without it; a failed read leaves only its part out.

## Common errors

- The build fails with an ambiguous route: the slot's catch-all named differently from the group's `[...rest]`. Give it the same name.
- An unknown product in the panel shows a bare "404" in place of the whole site: `notFound()` in the slot reaches the group's `not-found.tsx`. Give the intercepting segment its own `not-found.tsx`.
- Opening the panel remounts the page behind it: `PageTransition` keyed by the address. Key it by the segments under the layout (`useSelectedLayoutSegments`) and render the slot outside the crossfade.
- A tapped card stays locked after the panel closes: the page under the panel is never unmounted. `ActivateOnTap` also unlocks on `popstate`.
- The panel keeps the shop's title: metadata of a page in a slot is not applied on a client navigation. Name the dialog after the product instead.
- The photo flies from a card on one page to the same product on the next: the card is named as it arrives. Name it from the next frame.
- The morph plays one time in seven: a transition type on the link (`transitionTypes`) was lost on some navigations in Next.js 16.3.6. Do not key the morph on it.
- The browser crashes in WebKit after closing the panel: a modal that leaves the top layer after a morph. The morph is left out in the Safari engine.
- Closing the panel never morphs: back is a `popstate`, which React renders at once, never in a view transition.
- Two elements with the same `view-transition-name`: a mosaic photo and the viewer's photo both named. The one shown gives its name up.
- The cart count is lost on the next page in WebKit only: a `Secure` cookie set over `http://localhost`. It is `Secure` everywhere but localhost itself.
- WebKit on Windows reports every cookie as `SameSite=None` in Playwright: read the attributes in the `Set-Cookie` header.
- A public page becomes dynamic: something in the layout read the cookie. The count is fetched in the browser.
- The error page after a cart button, with no network or over the rate limit: a Server Action with no answer of its own rejects in the browser. Call every action through `reachCart`.
- An expired cart is not seen as one: `cartLinesAdd` on a cart id that does not exist answers a non-null cart with a user error on `cartId` (code `INVALID`). Map by the error, not only by a null cart.
- A cart line goes past 10: Shopify merges lines of the same variant. Read the cart before adding.
- An end-to-end run in Firefox times out at random: other heavy work on the machine at the same time. Run the suite alone.

## Verification

Run `pnpm lint`, `pnpm typecheck`, `pnpm test` and `pnpm test:e2e` (example data, including `e2e/product-page.spec.ts` and `e2e/cart.spec.ts`). Then, with the store connected, the cart scopes on and the store's password removed (on 2026-11-30 the checkout led to the password page):

| Check | Expected |
|---|---|
| Open a product from the shop, reload | The panel over the shop, then the full page |
| Choose a variant, add 2 | The toast, the header counts 2 |
| `/cart`, change and remove | Totals from Shopify; empty state at the end |
| "Finalizar compra" | Shopify's checkout, in the page's language |
| `/sitemap.xml` | The shop, its sections and its products, in both languages |
