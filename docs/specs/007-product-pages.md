# 007. Product pages and the cart

- Status: approved by the owner on 2026-11-27. In progress: T1 to T12 done; T13 waits for the supplier.
- Idea: `../ideas/product-pages.md`
- Decisions: `../decisions/0014-shopify-headless-commerce.md`, `../decisions/0016-search-rate-limit.md`, `../decisions/0013-e2e-test-runner.md`, `../decisions/0010-icons-lucide.md`

## Objective

A visitor opens a product, sees everything about it and buys it. After this spec:

- every product has its own address, `/products/<handle>`, in the sitemap;
- a click on a product anywhere in the site opens it in a panel over the page it came from. The address changes, back closes the panel, and a shared link or a refresh shows the same layout as a full page;
- the panel and the page show the photos in a mosaic, a buying column that stays fixed while the photos scroll, and the full details below;
- a photo opens in a viewer;
- a product made to measure asks for the vehicle: a vehicle already made is bought, another one prepares a quote email;
- the cart holds lines, changes quantities, shows the totals Shopify computes and hands over to Shopify's checkout.

## Out of scope

- The customer garage, a "fits my bike" filter and the customer account area. They are a separate idea, kept on the branch `idea/customer-garage`.
- Compatibility with bikes, until the supplier's answer says where it comes from (open point 1, T13).
- Shipping cost and delivery time before checkout: there is no confirmed source (open point 4).
- Financing as its own line, reviews, related products, a wishlist.
- A contact form sent by the server: the quote is a prepared email (`mailto:`), because the project has no transactional email.
- Discount codes, gift cards, a cart drawer (decision 9 proposes a page).
- Any write to Shopify other than the cart.

## Sources

Next.js 16.3.6 bundled docs, read 2026-11-26 and 2026-11-27:

- `01-app/03-api-reference/03-file-conventions/intercepting-routes.md`:
  - an intercepting route loads a route inside the current layout and masks the address;
  - a shared link or a refresh renders the full page, with no interception;
  - matchers `(.)`, `(..)`, `(..)(..)` and `(...)` are counted in route segments, not folders, and `@slot` folders do not count.
- `01-app/03-api-reference/03-file-conventions/parallel-routes.md`, "Modals":
  - a slot with `default.js` returning `null`;
  - the intercepting page inside the slot;
  - the slot rendered by the layout beside `children`;
  - closing with `router.back()`;
  - a catch-all page in the slot that returns `null`, because "client-side navigations to a route that no longer match the slot will remain visible";
  - on a hard navigation, unmatched slots render `default.js`, or a 404 without it.
- `01-app/02-guides/view-transitions.md`: React's `ViewTransition` in the App Router, morphing shared elements across a navigation.
- `01-app/03-api-reference/04-functions/cookies.md`:
  - a cookie is set only in a Server Function or a Route Handler, never while a Server Component renders;
  - a Server Action that sets a cookie returns the new UI in the same round trip.

Shopify, read 2026-11-27, version `2026-10`:

- Cart guide, https://shopify.dev/docs/storefronts/headless/building-with-the-storefront-api/cart/manage :
  - the cart id is `<token>?key=<secret>`, "Never expose the `secret` part of the ID";
  - without the key, mutations fail;
  - `checkoutUrl` is requested when the buyer goes to checkout and can be re-requested if stale;
  - server-side calls include the `Shopify-Storefront-Buyer-IP` header.
- `Cart`, https://shopify.dev/docs/api/storefront/latest/objects/Cart :
  - "Use the `checkoutUrl` field to direct buyers to Shopify's web checkout";
  - `cost` is "The estimated costs that the buyer will pay at checkout", priced by `buyerIdentity`;
  - `estimatedCost` and `discountAllocations` are deprecated;
  - `deliveryGroups` depend on a delivery address.
- `cartCreate`, `cartLinesAdd`, `cartLinesUpdate` and `cartLinesRemove`, https://shopify.dev/docs/api/storefront/latest/mutations/cartCreate (and the sibling pages):
  - each returns `userErrors` and `warnings`;
  - at most 250 lines per call;
  - quantity defaults to 1.
- Access scopes, https://shopify.dev/docs/api/usage/access-scopes :
  - the cart needs `unauthenticated_read_checkouts` and `unauthenticated_write_checkouts`;
  - `quantityAvailable` needs `unauthenticated_read_product_inventory`;
  - `tags` need `unauthenticated_read_product_tags`.
- `ProductVariant`, https://shopify.dev/docs/api/storefront/latest/objects/ProductVariant :
  - `availableForSale`;
  - `currentlyNotInStock`, "out of stock but still available for purchase (used for backorders)";
  - `quantityAvailable`, which needs a token;
  - `price` and `compareAtPrice`, `selectedOptions`, `image` (falls back to the product image), `sku`.
- `Product`, https://shopify.dev/docs/api/storefront/latest/objects/Product :
  - the `product(handle:)` query;
  - `description` (without HTML) and `descriptionHtml`;
  - `images` and `media`, `options`, `variants`, `selectedOrFirstAvailableVariant`, `variantBySelectedOptions`, `seo`;
  - `metafield` and `metafields(identifiers:)`, which need a token.
- Shopify Collective carries neither collections, tags nor metafields of a supplier's products (spec 005, decision 4).

Read at the start of the task that needs them, cited in its notes:

- `CartCost`, `CartLine` and the cart warnings guide (T6);
- `Shop.paymentSettings` (T8);
- React's `ViewTransition` reference and `addTransitionType` (T4, T5);
- the bundled docs on dynamic rendering, Route Handlers and Server Functions (T7, T9);
- where Vercel gives the buyer's address (T6);
- the WAI-ARIA dialog pattern (T4).

## Decisions taken with the owner

1. **Layout** (2026-11-26 and 2026-11-27, from the prototype of the idea): option A of the idea for every product, with option F inside it for products made to measure. The criteria of `../ideas/product-pages.md` are part of this spec.
2. **The panel opens everywhere** (2026-11-27): from the shop listing, a section listing, the featured products of the landing page and a product suggestion of the search bar.
3. **The cart joins this spec** (2026-11-27), so the page is complete. This reverses spec 005's "read-only by design": the Headless channel gets the two cart scopes (T6).
4. **Stock box** (2026-11-27):
   - a light box with a side bar in the colour of the state;
   - a dot of the same colour, the state and a line below it;
   - green "Pronto a enviar" over "Em stock".
5. **No financing line** (2026-11-27). Klarna in 3 instalments is one of the payment methods (open point 3).
6. **Viewer** (2026-11-27):
   - the photo grows from its place into the viewer and goes back to the photo shown;
   - thumbnails in a column on the left;
   - on a phone, in a row at the bottom.
7. **Made to measure** (2026-11-27):
   - "Qual a tua viatura?", with no list of vehicles under it;
   - "Outra viatura" prepares a quote email.

### Proposals approved with the spec

These came from the spec, not from the owner. The owner approved them with the spec on 2026-11-27.

8. **Address** `/products/<handle>`. `/shop/<handle>` is taken by the sections (`shop/[category]`), and a product and a section with the same handle would fight for it. English structure, Portuguese handles allowed (spec 005, decision 15).
9. **The cart is the existing `/cart` page.**
   - "Adicionar ao carrinho" adds the line and shows a toast with "Ver carrinho". The visitor stays on the product.
   - The header's cart button shows the number of items.
   - A drawer is left for later.
10. **"Desde"** on a card and in the buying column when the variants do not all cost the same (`priceVaries`, spec 005, T3 notes).
11. **Stock states from fields the storefront already reads**, with no inventory scope:
    - green: `availableForSale` and not `currentlyNotInStock`;
    - amber: `availableForSale` and `currentlyNotInStock`;
    - red: not `availableForSale`, and buying is disabled.

    The lines under the titles were set by the owner on 2026-11-30, provisional until the client confirms them (open point 2): green "Em stock", amber "Disponível para envio brevemente", red "Sem stock" (EN "In stock", "Available to ship soon", "Out of stock"). The titles are unchanged (T3 notes). The idea's amber "Envio em 3 a 5 dias" was a promise and is dropped.
12. **Made to measure is a product flag, not a product type.** A product metafield `lockmx.made_to_measure` (boolean), set by the client on the client's own products. Its variants are the vehicles already made, under one option, and the option's values are the names in the vehicle choice. This is not a type because product types are free text and never a key (spec 005, data rule 6). Waits for the client (open point 5).
13. **Description with its formatting** (revised by the owner on 2026-11-27, T2 notes). The proposal was `description`, Shopify's text without HTML, but it loses the paragraphs. The owner wants the client's formatting kept. The server reads `descriptionHtml` and turns it into blocks (paragraphs, headings, lists, bold, italic, line breaks) that the page renders as React elements. The merchant's HTML never reaches the page, so no sanitiser and no new dependency are needed. A link keeps only its text, and an unknown tag keeps its text.
14. **"Características principais" and specifications come from metafields** of the client's own products:
    - `lockmx.highlights`: a list of single-line texts;
    - `lockmx.specifications`: a list of `Label: value` lines.

    The page leaves out a block with no content. Supplier products have neither, because Collective does not carry metafields.
15. **No placeholder ships.** Warranty, shipping and compatibility are rows that render only when they have content. The prototype's striped slots are not built.
16. **Quantity** goes from 1 to 10 per line. The minus button is hidden at 1, and its place is kept so the control does not change width.
17. **The cart cookie:**
    - it holds only the cart id;
    - it is `HttpOnly`, `Secure` and `SameSite=Lax`, for 30 days;
    - only Server Functions set it.

    It is needed for a service the visitor asked for. Amended by ADR 0017 (open point 6): without consent it is a session cookie, and it lasts 30 days only with consent; spec 008, T2, builds it.

    As built: without the store the cookie also holds the example lines (T7 notes), and it is not `Secure` on a request to localhost itself (T8 notes). The inventory is `../compliance/cookies.md`.

## Open points

1. **Compatibility with bikes** (questions F5 and F6 for the supplier, 2026-11-27). Collective carries no metafields or tags. The client was told the supplier can share its products with the supplier keeping control of the data. The owner talks to the supplier on 2026-11-30. T13 waits for the answer.
2. **The stock states** (C5, F9): when a product is amber. The lines of decision 11 are the owner's provisional ones (2026-11-30), to confirm with the client; no delivery time is promised. Also whether Collective products report backorders like the store's own (spec 005, T11).
3. **Payment methods** (C6). Resolved by the owner on 2026-11-30: the list shown is Shop Pay, Visa, Mastercard, Apple Pay, Google Pay, Klarna, MB WAY and bank transfer, in the dictionaries (`shop.paymentMethods`), with or without the store. `Shop.paymentSettings` lists only cards and wallets, so it cannot give Klarna, MB WAY or a transfer (T8 notes). American Express, which that field reported, is not in the owner's list. Confirmed by the owner on 2026-12-01: every method of the list is available in the store's payment settings, MB WAY included; so is Multibanco (entity and reference), added to the list after MB WAY the same day.
4. **Shipping** (C8, F10): zones, costs and carriers. Delivery options in the Storefront API need a delivery address. The "Envio" row stays out until there is a source.
5. **Products made to measure** (C1 to C3, L5):
   - the vehicles already made and their prices;
   - the vehicles as variants;
   - the quote address (`crew@lockmx.com` until told otherwise);
   - the notice that goods made to the buyer's specifications have no right of withdrawal (DL 24/2014, art. 17.º). Built on 2026-11-30 with the team's own text, which the client may change (T10 notes). It is provisional: checking the current wording of art. 17.º and art. 4.º in the Diário da República is a launch condition (rule of `../compliance/README.md`).
6. **The cart cookie and consent.** Resolved by ADR 0017, accepted on 2026-12-02: a session cookie without consent, 30 days with it (`../decisions/0017-cookie-consent.md`). Built by spec 008, T2.
7. **Rate limit of the cart actions.** Resolved by the owner on 2026-11-30: ADR 0016's rule is widened to the cart actions (header `next-action`) and `/api/cart/count`, same numbers, one budget per address (`../decisions/0016-search-rate-limit.md`). The owner changed the rule in the Vercel dashboard on 2026-12-01, when T1 to T12 were merged, with the action Deny (403); its shared counter was checked the same day (ADR 0016). Found on 2026-11-30:
   - a Server Action "runs as a POST request against the page that invokes it" (Next.js 16.3.6 bundled docs, `01-app/02-guides/server-actions.md`), so the actions have no address of their own;
   - Vercel Hobby allows one rate limiting rule per project, and ADR 0016's rule on `/api/search` takes it;
   - a custom rule can join conditions with OR, match a request header with the "Exists" operator, and match a "Server Action Name" parameter (Vercel docs, rule configuration, last updated 2025-04-21; custom rules, 2026-09-10; rate limiting, 2026-08-28). How one rule's counter is shared across OR conditions is not documented;
   - `GET /api/cart/count` also reads Shopify when a cart cookie exists.

   The options were widening the single rule or the Pro plan; the owner chose the first.
8. **Warranty text** (C7), with legal review. The row stays out until it exists.
9. **English product titles and handles**, and pagination past 250 products. Carried from spec 005.

## Working branch

`feat/007-product-pages`, from `main` on 2026-11-27.

## Conventions for every task

The conventions of specs 004 to 006 apply unchanged:

- tests first;
- site components in `components/site/`, strings through props;
- primitives from `components/ui`;
- tokens only;
- every string in both dictionaries;
- a visual check at 320, 768, 1024 and 1440 px on the real route;
- each task ends with `pnpm lint`, `pnpm typecheck`, `pnpm test` and `pnpm test:e2e`.

The product data rules of spec 005 apply to every new shape: money in minor units, prices only as Shopify returns them, components get DTOs.

Added by this spec:

- **The browser never sends a price, a total or a stock state.** A cart action takes a variant id and a quantity, validates both on the server and reads the rest from Shopify.
- **The cart's secret key never reaches the browser.** The cart id is not in props, logs or errors. A line id does reach it, and carries the cart's token without the key (T6 notes).
- **Every cart read and write is `no-store`**, and sends the buyer's address in `Shopify-Storefront-Buyer-IP`.
- **Example data when the store is not connected** (spec 005, decision 5):
  - example products get details (photos as the neutral placeholder, variants, a made-to-measure example);
  - an example cart keeps its lines in the same cookie;
  - prices are read from the example catalogue on the server;
  - every example is marked "Exemplo";
  - end-to-end tests cover the cart this way, without a store.

## Tasks

### T1. Product address and the panel route
- Description: prove the routing before any layout.
  - Add `productPath(handle)` to `lib/site/public-paths.ts`.
  - Add the full page `app/[lang]/(marketing)/products/[handle]/page.tsx`, with only the title and a 404 for an unknown handle.
  - Add a `@modal` slot to `(marketing)/layout.tsx`, with:
    - `default.tsx` returning `null`;
    - a catch-all page returning `null`;
    - the intercepting page for `products/[handle]`, whose matcher is found against the docs and tested, not guessed.
  - Point to `productPath` from:
    - the cards of the listings and the featured carousel (replacing the link to `/contact`, spec 005, decision 7);
    - the product suggestions of the search bar (spec 005, T10 notes).
  - The intercepting page renders a bare dialog for now.
  - Check how the slot lives with the existing `[...rest]` catch-all, which calls `notFound()`, and with `PageTransition`.
- Planned files: `lib/site/public-paths.ts`, `app/[lang]/(marketing)/layout.tsx`, `app/[lang]/(marketing)/@modal/...`, `app/[lang]/(marketing)/products/[handle]/page.tsx`, `server/shop/listing-page.tsx`, `components/site/sections/featured-products.tsx`, `components/site/use-shop-suggestions.ts`, their tests, `e2e/product-page.spec.ts`.
- Acceptance criteria:
  - from `/`, `/shop`, a section and a search suggestion, a click opens a dialog over the page, and the address is the product's;
  - back closes the dialog and the page behind it has not reloaded;
  - forward opens it again;
  - a reload or a direct visit shows the full page;
  - navigating anywhere else from the dialog closes it;
  - an unknown handle is a 404 in both forms;
  - a tapped card on a device without hover still plays its lock-in before opening (`ActivateOnTap`).
- Tests: unit tests for `productPath` and the card links. End-to-end in both locales for every criterion above, on example data.
- Commit: `feat: add product addresses and the product panel route`
- Notes (2026-11-27):
  - Matcher: `@modal/(.)products/[handle]`. Neither the `(marketing)` group nor the slot is a segment, so the product page is on the slot's level. Proved from `/`, `/shop`, `/shop/tyres` (the deepest origin) and a search suggestion.
  - The slot has an empty `default.tsx`, an empty `page.tsx` (the home page, which a catch-all does not match) and an empty `[...rest]/page.tsx`. The catch-all takes the group's own name: `[...catchAll]` beside the group's `[...rest]` failed the build as an ambiguous route.
  - `notFound()` in the slot passes the group's `not-found.tsx`, which holds only the page beside the slot, and Next.js showed its bare "404" in place of the whole site. The intercepting segment has its own `not-found.tsx`: the not-found message in the panel, with its link home.
  - Until T2, the page finds the product by its handle in the listing of the whole shop (`findShopProduct`).
  - The panel is the `Dialog` primitive (`size="lg"`) in `product-panel.tsx`, every way of closing calling `router.back()`. Extending the primitive or not is still T4's decision.
  - Files outside the planned list: `app/[lang]/(marketing)/page.tsx` (the featured carousel's links), `server/shop/search-suggestions.ts` (where a suggestion's address is built; `use-shop-suggestions.ts` did not change), `server/shop/shop-listing.ts`, `components/site/page-transition.tsx`, `components/site/product-panel.tsx`, `components/ui/core/activate-on-tap.tsx`, the dictionaries (`shop.panel.close`), `e2e/shop-home.spec.ts`. `shopSearchPath` lost its only use and was removed.
  - `PageTransition` was keyed by the address, so opening the panel remounted the page behind it. It is keyed by the segments under the layout (`useSelectedLayoutSegments`), which stay while the panel is open. The slot is rendered outside the crossfade.
  - WebKit crash: a modal dialog leaving the top layer during a view transition crashed Playwright's WebKit on Windows (desktop and the iPhone project), also when the dialog was closed before being removed. A transition with the dialog open did not. React starts a view transition whenever a `ViewTransition` boundary is inserted or removed, even with `"none"` as its animation (`trackEnterViewTransitions` in the `react-dom` bundled with Next.js). So a page left from under the open panel keeps the boundary's key (a count of boundaries, not the page, so a later return to the page the panel was over still crossfades), and no transition starts; the end-to-end tests count the calls (none from the panel, one for an ordinary link). Real Safari and WebKit on Linux (CI) are not verified.
  - Input to T4: the photo growing back into the card is a view transition that runs while the modal leaves the top layer, the case that crashed. The morph of decision 6 and the choice of the dialog are decided with that in mind.
  - The panel of a product has no link of its own yet, and the page behind it is inert. Leaving it for another page is tested through the history (`history.go(-2)`), and leaving it through a link with the not-found panel's link home.
  - `ActivateOnTap` unlocked a card only when its page was unmounted. A page kept under the panel is not, so a tapped card stayed locked after the panel closed. It also unlocks on `popstate`, which the back button and `router.back()` fire.
  - `params.handle` arrives decoded: `/pt/products/%65xample-rear-tyre` gave 200 (`next start`, 2026-11-27), so a handle with accents is compared as the store gives it.
  - `products/[handle]` and the intercepting route render on demand, like `shop/[category]`; every other page kept its marker in the build output.

### T2. Product detail data
- Description:
  - Add a `ProductDetail` shape in `lib/shop/product.ts`:
    - the summary fields;
    - every image;
    - the description as text;
    - the options;
    - the variants, each with id, title, selected options, price, compare-at price, `availableForSale` and `currentlyNotInStock`;
    - SEO title and description;
    - `madeToMeasure`, `highlights` and `specifications` (decisions 12 to 14).
  - Add a `stockState(variant)` function with decision 11.
  - Add `getProduct(handle, locale)` in `server/shopify/` (`product(handle:)`, `@inContext`, the three metafields by identifier), mapped and validated like the catalogue. A failed read gives `null`.
  - Extend the example catalogue with details, including one made-to-measure example with three vehicles.
- Planned files: `lib/shop/product.ts`, `lib/shop/stock-state.ts`, `server/shopify/product.ts`, `server/shop/example-catalogue.ts`, `server/shop/product-page.ts`, their tests.
- Acceptance criteria:
  - the page asks for a product without knowing where it comes from;
  - a product with a malformed amount is left out, as in spec 005;
  - absent metafields give empty lists, not errors;
  - an example product is flagged.
- Tests: unit tests with a `fetch` double for the mapping, the three stock states, absent metafields, an unknown handle and both locales.
- Commit: `feat: read product details from the store`
- Notes (2026-11-27):
  - `getProduct(locale, handle)` in `server/shop/product-page.ts`: the spec wrote `getProduct(handle, locale)`, the code's convention puts the locale first (`findShopSection(locale, key)`). It replaces T1's `findShopProduct`, removed with its tests. Null for a handle the shop does not have, a product that cannot be read exactly and a failed read: the page is then not found, never an example.
  - The summary fields come from `toProductSummary`, so "Desde" and the compare-at rule are the cards' own. A variant's compare-at price is kept only when greater than its price, in the same currency. A malformed price of any variant leaves the product out.
  - Each variant carries its `sku` too, outside the planned list: T3 shows it in the buying column.
  - Options are read from `optionValues` (`values` is deprecated). Photos and variants are read up to 250, one page.
  - Metafields are matched by namespace and key, not by position. Only `"true"` makes a product made to measure. A list that is not a JSON array of texts gives an empty list; blank lines are left out. A specification line is split at its first colon, and one without a label or a value is left out. Each metafield definition needs storefront access in Shopify, or the store answers null (an empty list): to tell the client with open point 5.
  - Checked against the store (2026-11-27, read only): the query is valid; an unknown handle gives `null`; a product with no choices has the option `Title` with `Default Title`; absent metafields are `null` entries; SEO fields are `null` when unset.
  - `description` loses the paragraphs: the store's "LockMX Pit Station" has several `<p>` in `descriptionHtml` and one single line in `description`. The owner chose to keep the formatting (decision 13, revised): `description` is now blocks read from `descriptionHtml` by `server/shopify/description.ts`, in a commit of its own after T2. The store's descriptions used only `p`, `strong` and `em` on 2026-11-27, with an empty paragraph (`<p> </p>`) that is left out. The helmet support example has paragraphs, bold text and a list.
  - Example data: the nine examples are kept (the listings' end-to-end tests count them). The boot support is made to measure, with three example vans at one price; the front tyre has two sizes, one on order; the hanger is on order; the T-shirt's XL is not for sale; the helmet support has highlights and specifications. Every example shares one description and has no photos. A unit test keeps each card's price, "Desde", compare-at price and availability in line with its variants, and variant ids unique.

### T3. Product view
- Description: the content shared by the panel and the page, as server components with strings through props.
  - The mosaic: the first photo wide, the rest in two columns.
  - The buying column, in the order of the idea:
    1. type and SKU;
    2. title;
    3. price (or "Desde");
    4. stock box (decision 4);
    5. the buying controls (a slot filled by T8);
    6. payment, and warranty when it exists;
    7. "Características principais".
  - The column stays fixed while the mosaic scrolls, then moves up with it.
  - The details below: the description as paragraphs and the specifications table, each only with content.
  - Page metadata from the SEO fields.
  - The stock box is a site component; it never shows the state by colour alone.
- Planned files: `components/site/product-view.tsx`, `components/site/product-gallery-mosaic.tsx`, `components/site/stock-status.tsx`, `app/[lang]/(marketing)/products/[handle]/page.tsx`, the dictionaries, their tests, `e2e/product-page.spec.ts`.
- Acceptance criteria:
  - the layout of the idea at 1024 and 1440 px;
  - a single column at 320 and 768 px, with the photos sliding sideways;
  - every block without content is absent;
  - the heading order is valid;
  - no sideways scroll at 320 px.
- Tests: unit tests for each block, with and without content, and each stock state. End-to-end: the page in both locales, the fixed column at 1440 px (its position before and after scrolling the mosaic), metadata.
- Commit: `feat: add the product view`
- Notes (2026-11-27):
  - The view is `product-view.tsx`, with `product-gallery-mosaic.tsx`, `stock-status.tsx` and `product-description.tsx` (the description's blocks, decision 13). The page renders it; the panel is still the bare dialog until T4.
  - No `Section` around the view: its eyebrow and title would repeat the column's type and title. The view has the page's container and its own `h1`; the column's headings and the details' are `h2`, a heading of the merchant is `h3`.
  - The column shows the SKU and the stock of one variant until the buyer chooses (T8): the first for sale, or else the first (`lib/shop/variants.ts`). With "Desde" it may not be the cheapest.
  - "Desde" is text before `Price`, which has no prefix. The price is the card's (`summaryPrice`, from `product-summary-card.tsx`).
  - Stock texts: green is the spec's ("Pronto a enviar" over "Em stock"). Amber ("Sem stock de momento" over "Disponível por encomenda") and red ("Sem stock previsto" over "Indisponível para compra") are proposals that promise no date, for the owner to confirm (open point 2). The owner replaced the amber and red lines on 2026-11-30 (decision 11).
  - Payment and warranty are absent, not placeholders (decision 15): payment waits for T8 and open point 3, warranty for open point 8.
  - The photos slide sideways in a `ScrollRegion`, now exported by `components/ui`. A photo without alternative text is named "{title}, fotografia {index} de {total}". The first photo is preloaded (`preload`; `priority` is deprecated in Next.js 16, bundled `image.md`).
  - The examples keep one placeholder: several placeholder photos would need an image file with the token colours written by hand. The end-to-end test makes the mosaic as tall as a real one to check the fixed column. The layout with photos was checked against the store's "LockMX Pit Station" (two photos, 2026-11-27, read only); it shows 0,00 € and "Sem stock previsto" because the store has it at 0.0 and not for sale.
  - The column's top is the header's height (`top-header`), so it sits 1 px under the header's border.
  - Metadata: the store's SEO fields, or the title and the first 160 characters of the description, cut at a word (`productMetadata`), or the site's description. The metadata of the intercepting page is not applied on a navigation in the site (Next.js 16.3.6, checked end to end; the bundled docs say nothing about it), so the panel keeps the title of the page under it, and the panel route exports none.
  - Visual check at 320, 768, 1024 and 1440 px on the example and on the store's product: no sideways scroll.

### T4. The product panel
- Description: the intercepting page wraps the product view in a panel.
  - Desktop:
    - a native modal dialog over the page, the full width and about 88% of the height, centred;
    - the page darkened by the backdrop above and below;
    - the close button on the backdrop at the top right, inside the dialog's markup and tab order;
    - the panel scrolls inside.
  - Phone: full screen, with the close button over the panel and the buying bar fixed at the bottom.
  - Escape, the close button and a click on the backdrop call `router.back()`.
  - The card's photo grows into the first photo of the panel and back (`ViewTransition`), with a transition type of its own so the page crossfade of spec 006 does not play.
  - Whether this extends `components/ui/surfaces/dialog.tsx` (sizes `sm` to `lg`) or is a site component on the native element is decided by reading it. Decided in the task notes.
  - The owner confirmed on 2026-11-27 that the photo going back into the card on close is wanted. It is the case that crashed WebKit in T1 (T1 notes), so it is the first slice of T4, tried on WebKit before the rest. If it still crashes, the trade-off goes back to the owner.
  - Decided by the owner on 2026-11-27, after the first slice (T4 notes): the photo grows from the card into the panel outside the Safari engine (Chrome, Edge, Brave, Firefox, Android). In the Safari engine, which every browser on the iPhone uses, the panel opens with a simple animation. The photo does not go back into the card on close, in any browser.
- Planned files: `components/site/product-panel.tsx`, the intercepting page, `styles/tokens.css` (durations, if new), `app/globals.css` (reduced motion of the new transition), their tests, `e2e/product-page.spec.ts`.
- Acceptance criteria:
  - focus moves into the panel and back to the card on close;
  - the page behind is inert;
  - under reduced motion nothing moves;
  - the morph does not run without browser support, and the panel still opens.
- Tests: unit tests for the ways of closing and the labels. End-to-end: focus, Escape, a backdrop click, back, reduced motion, the 320 px layout.
- Commit: `feat: open products in a panel over the page`
- Notes (2026-11-27):
  - First slice, the morph, tried in Chromium, Playwright's WebKit (desktop and the iPhone project, on Windows) and Firefox:
    - opening morphs the card's photo into the panel's first photo in all of them;
    - closing never morphs, in any browser. Back, and the close button through `router.back()`, are history navigations, and React renders an update made in a `popstate` event at once, never in a view transition (`shouldAttemptEagerTransition` in the bundled `react-dom`);
    - in WebKit, once the photo had morphed in, closing the panel crashed the browser in most runs (back, Escape, the backdrop, `history.go(-2)`), although no view transition ran on close. With only one side named, or neither, it did not crash. A panel outside the top layer (`show()`) stopped the crash on close, but one run in three still crashed on opening.
  - Decided by the owner (Decisions, under T4): the morph is left out in the Safari engine (`lib/site/browser-engine.ts`, the user agent read as MDN describes it). There the panel rises in. Real Safari was not tested: the owner has no Apple device, and Safari for Windows ended at 5.1.7, so it needs a Mac or an iPhone.
  - The panel is a site component on the native `<dialog>` (`showModal()`), not the `Dialog` primitive: the primitive's header and sizes are those of a short dialog, and the panel's close button sits above it on a wide screen. Every way of closing calls `router.back()`. The dialog opens in a layout effect, which React runs before it measures the view transition, so the panel's photo is captured. The panel goes away with the navigation, not with `close()`, so it gives the focus back to what opened it once it is gone.
  - The panel shows the product view, its first photo named for the morph. A product name is one at a time in the page, so a card gives its name up while its product is open. Which product is open comes from the slot's segments (`open-product.tsx`), not the address: the address of a navigation can change a commit before the panel arrives, and then the two halves of the pair are in different commits and do not morph.
  - A card takes its name only from the frame after it appears (`useSettled`). Named on arrival, the card of a product on a new page paired with the same product's card on the page left (the shop and the featured products of the home page) and flew across. A transition type on the card's link (`Link` `transitionTypes`, `share` keyed by it) was tried first: Next.js 16.3.6 lost the type on some navigations, in Chromium and Firefox alike, and the morph did not play. The end-to-end tests check the morph on opening and that a change of page flies no card.
  - A card is wrapped for the morph only where the photo can morph: a change of wrapper remounts its photo, and in WebKit the wrapper that came a frame after the page made a hover test of the footer fail one run in fifteen.
  - The `ProductCard` primitive takes `wrapImage`, a function that wraps its image box, so the morph stays in the site component. The price helper moved to `product-price.ts`, because `product-summary-card.tsx` became a client component.
  - The panel scrolls on its own: in it `--header-height` is 0, so the buying column sticks to the panel's top (`top-header` is written as `top: var(--header-height)`).
  - The not-found panel shows `NotFoundView`. The panel has its own `h1`, so the page's heading is looked for in `main` by the tests of T1.
  - Reduced motion: the global rule already stops the view transition pseudo-elements and the rise.
  - The phone's buying bar fixed at the bottom comes with the buying controls (T8), which it holds.
  - Visual check at 320, 768, 1024 and 1440 px on the example and on the store's "LockMX Pit Station": no sideways scroll in the panel.

### T5. Photo viewer
- Description:
  - A magnifier over a photo on hover and focus, never on a device without hover.
  - A click or Enter opens a viewer, a native modal dialog:
    - the large photo in the centre, thumbnails in a column on the left;
    - a position counter;
    - previous and next buttons, arrow keys, a click on a thumbnail.
  - The photo grows from the mosaic into the viewer. On close it goes back to the mosaic photo of the one shown.
  - Escape closes only the viewer.
  - Photos through `next/image` at the size each place needs.
- Planned files: `components/site/product-photo-viewer.tsx`, `components/site/product-gallery-mosaic.tsx`, their tests, `e2e/product-page.spec.ts`.
- Acceptance criteria:
  - operable with keyboard, pointer and touch;
  - the current thumbnail is marked with `aria-current`, not only with colour;
  - thumbnails in a row at 320 px;
  - Escape in the viewer leaves the panel open.
- Tests: unit tests for moving between photos, wrapping around, the counter and the labels. End-to-end: open, move, close in the panel and on the page.
- Commit: `feat: add the product photo viewer`
- Notes (2026-11-27):
  - The example helmet support has four neutral example photos (`public/examples/photo-*.svg`, served unoptimised as every local SVG, bundled `image.md`), so the viewer can be seen and tested before the catalogue. Its card shows the first. The other examples keep the placeholder.
  - The mosaic became a client component: each photo is a button that opens the viewer. A product without photos has nothing to open.
  - The viewer is `product-photo-viewer.tsx`, on the native `<dialog>`, with the photo it shows held by the mosaic. The moving between photos wraps around (`lib/site/step-index.ts`). The counter is announced (`aria-live`). The thumbnails are a column on the left from 768 px and a row at the bottom below it. The current one has `aria-current` and the others are dimmed.
  - The morph follows the owner's decision under T4: outside the Safari engine only, where it crashed after a modal had morphed. Unlike the panel, the viewer is opened and closed by a change of state, not of the history, so it morphs on close too, into the mosaic photo of the photo shown. Each mosaic photo has a name of its own (from `useId`, unique in the page), and the photo the viewer shows gives its name up while it is open.
  - Escape in the viewer closes only it: its `cancel` is prevented and stopped, and the panel only answers a `cancel` of its own. Checked by keyboard and pointer in Chromium, Firefox and WebKit.
  - The magnifier scales the photo two times under the pointer, and holds the centre on focus, inside `(hover: hover) and (pointer: fine)` (`globals.css`).
  - The mosaic and viewer share the photo name helper (`photo-name.ts`).
  - Visual check at 320, 768, 1024 and 1440 px on the example.

### T6. Storefront cart client
- Description:
  - The owner adds `unauthenticated_read_checkouts` and `unauthenticated_write_checkouts` to the Headless storefront (an admin step, recorded in `../integrations/shopify-setup.md`).
  - `client.ts` takes a cache mode per request: the catalogue keeps `force-cache`, the cart is `no-store`. It also takes the buyer's address for `Shopify-Storefront-Buyer-IP`; where Vercel gives that address is read first.
  - `server/shopify/cart.ts` creates a cart (country PT, the page's language), adds, updates and removes lines, and reads a cart.
  - The cart is mapped to a `Cart` DTO with no id:
    - lines: variant, product title and handle, image, options, quantity, line cost;
    - subtotal and total, as Shopify returns them;
    - the number of items;
    - the warnings.
  - `userErrors` and `warnings` are mapped to a closed set of messages.
- Planned files: `server/shopify/client.ts`, `server/shopify/cart.ts`, `lib/shop/cart.ts`, `../integrations/shopify-setup.md`, their tests.
- Acceptance criteria:
  - no cart call is cached;
  - the cart id is only in the server module's input and output types, never in the DTO;
  - a Shopify error gives a typed failure, not a throw that reaches the page.
- Tests: unit tests with a `fetch` double for each operation, the headers, the mapping, errors and warnings.
- Commit: `feat: add the storefront cart client`
- Notes (2026-11-27):
  - Read 2026-11-27, version 2026-10: `Cart`, `CartCost`, `BaseCartLine` and `BaseCartLineConnection`, `CartLineCost`, `Merchandise` (only `ProductVariant`), `CartInput`, `CartLineInput`, `CartLineUpdateInput`, `CartBuyerIdentityInput`, the four mutations, `CartUserError` with `CartErrorCode`, `CartWarning` with `CartWarningCode`, the cart warnings guide, the contextual queries guide and the "Make server-side requests" section of the Storefront API page. Cited in `server/shopify/cart.ts`.
  - The owner added the two cart scopes to the Headless storefront on 2026-11-30 (`../integrations/shopify-setup.md`). Until then the client was tested with `fetch` doubles only; the check against the store is the last note.
  - The buyer's address comes from Vercel's `x-forwarded-for`, which Vercel overwrites "to prevent IP spoofing" (https://vercel.com/docs/headers/request-headers). `server/site/buyer-ip.ts` takes its first entry when it is an IP address, read with `node:net`, so no new dependency (`@vercel/functions` was not added).
  - The cart language is the page's (`@inContext(language:)`, which keeps applying on cart requests). The country is PT, in `buyerIdentity` when the cart is created.
  - `Cart` has no `warnings` field: warnings come only with a mutation. A read of the cart has none.
  - `CartCost` has no tax field that is not deprecated, so the cart shows the subtotal and Shopify's estimated total, and the page says tax and shipping are settled at checkout (T9).
  - What `cart(id:)` returns for an expired cart is not documented. A null cart, or a user error on `cartId`, is a cart not found. An unknown error code is "unavailable". Checked on 2026-11-30 (last note).
  - The client caches a page read as before. A cart request asks for `no-store` and sends no `next.revalidate`.
  - `checkoutUrl` is followed only when it is an `https:` address.
  - Checked against the store (2026-11-30):
    - add, change, remove, the totals and the header's count work;
    - a cart id that does not exist: the `cart` query answers null, and `cartLinesAdd` answers a non-null cart with a user error on field `["cartId"]`, code `INVALID`. Both are mapped to not found, and the action starts a new cart;
    - a line id is `gid://shopify/CartLine/<uuid>?cart=<token>`. A stale one gives a top-level GraphQL error `RESOURCE_NOT_FOUND`, shown as "unavailable";
    - Shopify caps a quantity at the stock with the warning `MERCHANDISE_NOT_ENOUGH_STOCK`. The cart page shows it, and the product page's toast too (T8 notes);
    - the checkout went to `https://lockmx.myshopify.com/password`, because the store is password-protected. The checkout's language is **not verified** yet.

### T7. Cart actions and the cart cookie
- Description:
  - Server Actions in `server/shop/cart-actions.ts`: `addToCart`, `updateLine`, `removeLine`, `goToCheckout`.
  - Each validates its input:
    - a variant or line id of the expected shape;
    - a whole quantity from 1 to 10 (removal is its own action).
  - Each reads and writes the cookie of decision 17 and returns the new `Cart` DTO.
  - `goToCheckout` asks for a fresh `checkoutUrl` and redirects to it.
  - Without the store, the same actions work on the example cart.
  - A Route Handler `GET /api/cart/count` (`no-store`) gives the header its number.
- Planned files: `server/shop/cart-actions.ts`, `server/shop/cart-session.ts`, `server/shop/example-cart.ts`, `app/api/cart/count/route.ts`, their tests.
- Acceptance criteria:
  - an invalid id or quantity is refused before any call to Shopify;
  - a price or total sent by the browser is ignored, because no action takes one;
  - an expired or unknown cart starts a new one;
  - the cookie has the attributes of decision 17.
- Tests: unit tests for validation, the cookie, the example cart, an expired cart and the count route.
- Commit: `feat: add cart actions and the cart cookie`
- Notes (2026-11-27):
  - Read 2026-11-27 (bundled Next.js docs): `02-guides/server-actions.md`, "Security" (an action is a POST anyone can send: validate input, constrain the return) and "A single response carries data and UI" (setting or deleting a cookie re-renders the current page); `04-functions/cookies.md` (cookies are set only in a Server Function or Route Handler; the options); `04-functions/redirect.md`; `01-getting-started/15-route-handlers.md` (a Route Handler is not cached by default).
  - The actions take the page's language as an argument, checked against the site's: root parameters are read only in Server Components (`next-root-params.md`).
  - Input: a Shopify variant id (`gid://shopify/ProductVariant/<digits>`), or an example one without the store; a line id (`gid://shopify/CartLine/…`, bounded and without spaces: the documentation does not give the shape after the type; the store's were `<uuid>?cart=<token>` on 2026-11-30, T6 notes); a whole quantity from 1 to 10. Anything else is refused before any call to Shopify. No action takes a price, a total or a stock state.
  - A line never goes past 10: before adding, the action reads the cart and refuses an addition that would. This costs one read per addition.
  - The cookie is written only when the cart it names changes (a new cart, or the example lines), since setting it re-renders the page. With the store, an addition to an existing cart leaves it as it is.
  - An expired or unknown cart (`not-found`): an addition starts a new cart; a change or a removal forgets the cookie and says so.
  - The example cart keeps `example:<variant>*<quantity>.…` in the same cookie. A value this site did not write, or one of the other kind (the store connected or disconnected since), is no cart.
  - `GET /api/cart/count` answers `{ count }` with `Cache-Control: no-store`; 0 without a cart or when it cannot be read.
  - The cart is the buyer's own and read per request (`current-cart.ts`), never cached.
  - Without the store, "Finalizar compra" leads to `/<lang>/cart/example-checkout`, the page T9 adds.

### T8. Buying controls
- Description:
  - Read `Shop.paymentSettings` first (open point 3).
  - A client component in the buying column:
    - the variant choice when a product has options. A made-to-measure product asks "Qual a tua viatura?" with "Outra viatura" last;
    - price and stock follow the chosen variant;
    - `QuantityStepper` hides its minus at the minimum, keeping its width (decision 16). The prop is added to the primitive and to `../design/components.md`;
    - "Adicionar ao carrinho" calls `addToCart`, shows a toast with "Ver carrinho", and is disabled with its reason when the variant is red;
    - the phone's bottom bar repeats price and button.
  - The payment row lists the methods from `Shop.paymentSettings`, or from the dictionaries if that field cannot give them.
- Planned files: `components/site/product-buy.tsx`, `components/ui/forms/quantity-stepper.tsx`, `../design/components.md`, the dictionaries, their tests, `e2e/product-page.spec.ts`.
- Acceptance criteria:
  - an item added shows in the cart count without reloading;
  - a red variant cannot be added;
  - the choice and the quantity are reachable and labelled by keyboard;
  - an action error shows its message.
- Tests: unit tests for the variant choice, the stepper's hidden minus and the disabled state. End-to-end on the example cart: add, count, toast, a red variant.
- Commit: `feat: add the buying controls of a product`
- Notes (2026-11-27):
  - `Shop.paymentSettings` read on the store on 2026-11-27 (read-only probe): `acceptedCardBrands` Visa, Mastercard and American Express; `supportedDigitalWallets` Shop Pay, Apple Pay and Google Pay. MB Way, Multibanco and Klarna are not in these two lists, so whether the store takes them waits for open point 3. The payment row names the codes the dictionaries know (`shop.paymentMethods`), in Shopify's order, and leaves out one they do not. Without the store, or when the read fails, there is no payment row: no list is written by hand.
  - Changed on 2026-11-30 (open point 3): the payment row is the owner's list in the dictionaries (`shop.paymentMethods`), shown with or without the store. The read of `Shop.paymentSettings` (`server/shopify/payment.ts`) was removed, since it names only cards and wallets.
  - Added on 2026-11-30: a warning of the store on an addition (less stock than asked, T6 notes) is shown in the toast, which then takes the `info` tone, in the cart's words (`shop.cart.warnings`).
  - The price, the stock and the reference moved from the server part of the view into `product-buy.tsx`, since they follow the choice. A product with one variant has it chosen. With a choice, nothing is chosen at first: the price is the product's ("Desde" when the variants do not all cost the same, decision 10), the stock and the reference are those of the variant the page shows (T3), and the button is disabled with "Escolhe: <option>".
  - A made-to-measure product asks "Qual a tua viatura?" over its one option, with "Outra viatura" last. Choosing it hides the stock, the quantity and the button and shows what T10 adds.
  - The disabled button names its reason with `aria-describedby`: an option to choose, a combination that does not exist, a variant not for sale.
  - The toast is in a `Toaster` of the buying controls, not of the layout: in the panel the page behind is inert, and a toast there could not be reached.
  - The header's count (`use-cart-count.ts`) comes with this task, since its acceptance asks for it. The header asks `/api/cart/count` after the page loads, and the cart actions tell it the new count with a browser event (`lib/site/cart-count.ts`). The layout never reads the cookie. T9 keeps the cart page.
  - The phone's bar (`data-buy-bar`) is fixed at the bottom below 1024 px, with the price and the button. The button of the column shows from 1024 px only, so a phone has one. The view leaves room for the bar at the bottom.
  - The cart cookie is not `Secure` on a request to localhost itself (`cartCookieOptions` in `cart-session.ts`): Playwright's WebKit did not keep a `Secure` cookie set over `http://localhost`, where Chromium and Firefox did, and the count was lost on the next page. Every other address keeps decision 17's `Secure`.
  - Visual check at 320, 768, 1024 and 1440 px on the example tyre and the boot support: no sideways scroll.
  - `QuantityStepper` takes `hideDecreaseAtMin` (decision 16): the minus button is `invisible` and `aria-hidden` and leaves the tab order, keeping its place. Recorded in `../design/components.md`.

### T9. Cart page and header count
- Description:
  - `/cart` shows the lines with `CartLine`: quantity through `updateLine`, removal through `removeLine`.
  - It shows the subtotal and total as Shopify returns them, the warnings, and "Finalizar compra" through `goToCheckout`.
  - The empty state stays.
  - The header's cart button shows the count from `/api/cart/count`, read in the browser after load. The layout never reads the cookie, so the public pages stay static. Checked against the bundled docs on dynamic rendering.
  - The page says that tax and shipping are settled at checkout, until there is a source for shipping (open point 4).
- Planned files: `app/[lang]/(marketing)/cart/page.tsx`, `components/site/cart-view.tsx`, `components/site/site-header-actions.tsx`, the dictionaries, their tests, `e2e/cart.spec.ts`.
- Acceptance criteria:
  - a change of quantity updates the totals from the server;
  - the checkout button leads to Shopify's checkout, and on example data to a marked example page;
  - the public pages stay static in the build output.
- Tests: unit tests for the view with and without lines and warnings. End-to-end on the example cart: change, remove, empty, count, both locales; the build output for static pages.
- Commit: `feat: add the cart page and the header count`
- Notes (2026-11-27):
  - The header's count came with T8, whose acceptance asked for it (T8 notes). This task adds the cart page and the page of the example checkout.
  - `cart-view.tsx` shows the cart the server read, then each cart the actions answer with: the totals are never worked out in the browser. A quantity typed in the field is sent 400 ms after the last change, since the stepper reports each valid key (`../design/components.md`).
  - The totals are Shopify's subtotal and estimated total (`CartCost` has no tax field that is not deprecated, T6 notes), with "Os impostos e o envio são calculados no checkout." until there is a source for shipping (open point 4).
  - Without the store, "Finalizar compra" leads to `/<lang>/cart/example-checkout`, marked "Exemplo", with `noindex` and out of the sitemap.
  - `/cart` is now rendered per request, since it reads the cookie. The build output on 2026-11-27 kept every public page prerendered (`/pt`, `/en`, the modular system, contact, the policies); an end-to-end test reads `.next/prerender-manifest.json` for it.
  - Playwright's WebKit on Windows reports every cookie as `SameSite=None`, so the end-to-end test reads the cookie's attributes in the `Set-Cookie` of the answer that sets it.
  - Visual check at 320, 768, 1024 and 1440 px with two lines: no sideways scroll.

### T10. Quote for a vehicle not made yet
- Description:
  - "Outra viatura" shows a short form: make and model (required), year, notes.
  - It prepares an email to the quote address with the product, its SKU and the answers as subject and body (`mailto:`), with a copy of the text.
  - Nothing is sent from the server.
  - The no-withdrawal notice of open point 5 is shown before buying a made-to-measure product.
- Planned files: `components/site/product-quote.tsx`, `lib/shop/quote-email.ts`, the dictionaries, their tests.
- Acceptance criteria:
  - the subject and body are encoded and carry only what the visitor typed;
  - the form validates in the browser and says what is missing;
  - the notice is present for a made-to-measure product, and only for one.
- Tests: unit tests for the email builder (encoding, empty fields) and the form.
- Commit: `feat: add the quote email for vehicles not made yet`
- Notes (2026-11-27):
  - The email goes to the contact address (`lib/site/contact.ts`, `crew@lockmx.com`), as open point 5 says until the client names another.
  - The subject and the body are built by `lib/shop/quote-email.ts` and percent-encoded in the `mailto:` address (RFC 6068), line breaks as CRLF. The body holds the product, its reference and only what the visitor typed; an empty answer is left out. The reference is the one all the variants share, or none (`sharedSku`).
  - Make and model are required. The form says what is missing, in one alert and beside each field, and prepares nothing until both are there. Once prepared, the text of the email is shown with "Copiar texto", for a visitor with no email app.
  - The no-withdrawal notice, built 2026-11-30 with the team's own text, which the client may change in the dictionaries (`productPage.buy.noWithdrawal`). It is shown in the buying column before the quantity and the add button, only for a made-to-measure product. Legal basis: DL 24/2014, art. 17.º, n.º 1, alínea c) ("Fornecimento de bens confecionados de acordo com especificações do consumidor ou manifestamente personalizados"), and art. 4.º, n.º 1 (the pre-contract information when there is no right of withdrawal: alínea n) in the 2016 consolidated text; `../compliance/returns-and-withdrawal.md` cites p); to confirm in the Diário da República with the launch check). The source read: the PGDL consolidated text as printed on 2016-02-03, published by FDUL (https://www.fd.ulisboa.pt/wp-content/uploads/2023/03/Decreto-Lei-24-2014-contratos-celebrados-a-distancia-e-fora-do-estabelecimento-comercial.pdf). It includes Lei 47/2014 but predates Lei 10/2023, which amended art. 17.º, and the Diário da República page did not load for automated reading: the current wording of art. 17.º is **not verified**, so the notice cites only "artigo 17.º", not the alínea. The notice is provisional until that check, a launch condition (open point 5).
  - The end-to-end test checks the form and its validation; opening the email app is not checked in a browser, only in the unit tests (`open-email.ts` is replaced there).

### T11. Sitemap of the shop
- Description:
  - `/shop`, its sections and every product published to the channel join the sitemap, in both locales, read from the store.
  - Example data never enters it.
  - `e2e/shop-listing.spec.ts` stops expecting `/shop` to be left out.
- Planned files: `app/sitemap.ts`, `lib/site/public-paths.ts`, `server/shop/sitemap-entries.ts`, their tests, `e2e/seo.spec.ts`, `e2e/shop-listing.spec.ts`.
- Acceptance criteria:
  - with the store, the shop pages are in the sitemap;
  - without it, they are not;
  - a failed read keeps the rest of the sitemap.
- Tests: unit tests with a double for the store read. End-to-end on the sitemap.
- Commit: `feat: add the shop to the sitemap`
- Notes (2026-11-28):
  - `server/shop/sitemap-entries.ts` gives the shop, the sections of the `shop` menu and every product the storefront reads, in Portuguese: the handles are the same in both languages (open point 9). The sitemap adds them to the public pages, in both locales, with language alternates.
  - Without the store there are none, so example data never enters the sitemap. The end-to-end tests run without the store: `e2e/shop-listing.spec.ts` keeps checking that `/shop` is not in the sitemap, now named for that case. The sitemap with the store is covered by unit tests with doubles of the two reads.
  - A failed read leaves only its own part out: the shop stays with the other part.
  - The reads are the cached page reads of `client.ts`; at most 250 products (open point 9, pagination).

### T12. Documentation and checklist
- Description: update the docs that describe what this spec built:
  - `../architecture.md`: the new folders and the cart flow;
  - `../design/components.md`;
  - `../integrations/shopify-setup.md`: the metafield definitions of decisions 12 and 14, and the cart scopes;
  - the cookie in `../compliance/`;
  - the checklist `../checklists/05-product-pages.md`.
- Planned files: the files above.
- Acceptance criteria: every new module and admin step is described where the docs index says it belongs.
- Tests: no tests, documentation only.
- Commit: `docs: record the product pages and the cart`
- Notes (2026-11-28):
  - `../architecture.md` and `../design/components.md` were updated with each task. The metafield definitions and the cart scopes were already in `../integrations/shopify-setup.md` (T2 and T6).
  - New: `../compliance/cookies.md`, the inventory of the cart cookie. Whether it is exempt from consent is left open (open point 6), not answered.
  - New: `../checklists/05-product-pages.md`.

### T13. Compatibility with bikes (waits for the supplier)
- Description: show the bikes a product fits, in the buying column, from the field the supplier's answer names (open point 1). Hidden when a product has none.
- Planned files: decided when the answer arrives.
- Acceptance criteria and tests: written with the answer, before the task starts.
- Commit: `feat: show the bikes a product fits`
