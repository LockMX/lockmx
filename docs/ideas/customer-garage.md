# Customer garage and account area

## Objective

Let a rider find the products that fit their bike. The client sells the supplier's accessories and equipment for motorcycles next to their own products, and wants riders to find those by their bike: make, model and year, and for tyres the tyre size.

The same flow covers the customer's account area (order history, addresses). A buyer needs it, and it was not planned since the shop moved to Shopify (ADR 0014).

## Criteria

- A rider can see for which bikes a product is meant.
- A rider can narrow the shop to the products that fit their bike, and the tyres to their size.
- Made-to-measure supports for vehicles the client has not made yet are found by browsing the supports, not by bike.
- One account per customer: the Shopify account. No second login of our own.
- Personal data only through a flow documented in `docs/`.

## Options

From the cheapest to the most expensive (considered 2026-11-26):

| Step | What the rider gets | Cost |
|---|---|---|
| 0. Compatibility on the product, from the supplier's data | Sees the bikes a product fits | Very low |
| 1. A "my bike" filter in the shop, with the bike in the address | Sees only what fits, without an account or storage | Low |
| 2. A garage kept on the device | The filter remembers the bike on that device | Low to medium. Device storage falls under the cookie policy, whose consent ADR is open |
| 3. A garage in the Shopify customer account | The bike follows the customer across devices | Medium to high. Not confirmed (below) |
| 4. Our own accounts and database | The same as 3 | The highest, and two logins per customer. Rejected by the owner |

What was found about step 3 (Shopify documentation, read 2026-11-26):

- **What the Customer Account API offers:**
  - Shopify's hosted login page, with an email and a one-time code.
  - A `metafieldsSet` mutation that writes metafields on the customer.
  - Source: [Getting started](https://shopify.dev/docs/storefronts/headless/building-with-the-customer-account-api/getting-started) and [metafieldsSet](https://shopify.dev/docs/api/customer/latest/mutations/metafieldsSet).
- **Not confirmed:** whether a storefront connected through the Headless channel (not an app) can write customer metafields.
  - The page about metafield writes is written for apps and their customer account extensions ([Metafields in customer accounts](https://shopify.dev/docs/apps/build/customer-accounts/metafields-in-customer-accounts)).
  - Needs a technical proof on a development store before any decision.
- **Callback addresses:** they must use HTTPS. Shopify does not accept `localhost` or `http`, so local development needs a tunnel (getting-started page).
- **Session:** the official tutorial keeps the token in a database table ([Authenticate customers](https://shopify.dev/docs/storefronts/headless/building-with-the-customer-account-api/authenticate-customers)). The alternative to evaluate is an encrypted, httpOnly cookie set by our server, which needs no database table.
- **Price:** no price of its own was found for the Customer Account API, nor which plans include it. Not confirmed.

Filtering by the supplier's data:

- The Storefront API filters the products of a collection by a product metafield of type integer, decimal, single-line text or boolean.
- The filters are set up in the Search & Discovery app.
- Source: [ProductFilter](https://shopify.dev/docs/api/storefront/latest/input-objects/ProductFilter) and [MetafieldFilter](https://shopify.dev/docs/api/storefront/latest/input-objects/MetafieldFilter).
- A product that fits many bikes may not fit those types well: to verify against the real data.
- Shopify Collective carries neither metafields nor tags into the LockMX store (`../integrations/shopify-setup.md`, "Products"). Compatibility kept by the supplier in either arrives empty, so a metafield filter would have to be filled in the LockMX store.

## Open questions

- **The supplier's data:** in which field of the store each product's compatibility arrives, and in what shape. Validate with a real supplier product (spec 005, T11). Every step above step 0 depends on it.
- **The account area:**
  - whether a link to Shopify's own hosted account page is enough for order history and addresses in a headless store, or whether it has to be built with the Customer Account API;
  - to verify at the official source.
- **Which step to launch with,** after the client sees the costs above.
- **The ADR before steps 2 to 4:** device storage, or authentication with personal data.

## Outcome

None yet. Its own flow, after the product pages (`product-pages.md`).
