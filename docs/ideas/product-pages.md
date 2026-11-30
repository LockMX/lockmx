# Product pages

## Objective

Replace the product cards' link to `/contact` (spec 005, decision 7) with product pages. Two goals:

- Show the visitor everything about a product and let them buy it without losing their place in the shop.
- Give each product its own address that can be shared and indexed (the shop joins the sitemap with this spec, spec 005 "Still open").
- Let them buy it: the cart and the hand-over to Shopify's checkout join this spec, so the page is complete (owner, 2026-11-27). Spec 005 had planned them for the spec after; its "Still open" is aligned when this spec is written.

For amateur motocross riders, who use the fields and tracks and enter some races. The owner reports them as a mix of quick buyers and buyers who read the details.

## Criteria

Opening and closing:

- A click on a product card in the shop opens the product in a panel over the shop:
  - the panel takes the full width and most of the height (about 88%), centred;
  - the shop is darkened above and below it;
  - the close button sits on the darkened shop, at the top right, just above the panel.
- The address changes to the product's. Back closes the panel.
- A shared link or a refresh shows the same layout as a full page.
- The card's photo grows into the panel's first photo.
- Under reduced motion, every state change happens without movement.
- The panel is a dialog: focus stays inside it, Escape closes it, and the close button belongs to it even though it is drawn outside the panel.
- It keeps the two-tap rule of cards on touch devices (`ActivateOnTap`, spec 006).

Layout:

- Left: the photos in a mosaic. Right: the buying column, which stays fixed while the photos scroll. When the mosaic ends, both move up and the full details follow: description, assembly, specifications, what is in the box.
- The buying column, in order:
  1. category and SKU;
  2. title;
  3. price, exactly as Shopify returns it per variant;
  4. stock box;
  5. compatibility, when the product has it;
  6. quantity and "add to cart";
  7. shipping, payment and warranty;
  8. "Características principais" with its points.
- Stock box: a light box with a side bar in the colour of the state, a dot of the same colour, the state and a line below it. Three states:
  - green: "Pronto a enviar", with "Em stock" below;
  - amber: "Envio em 3 a 5 dias";
  - red: "Sem stock previsto", and buying is disabled.
- Quantity: "+" on the right, and "−" on the left only when the quantity is above 1. The control does not change width.
- Payment lists the store's methods, Klarna in 3 instalments among them. There is no separate financing line.
- Data that has no confirmed source yet (shipping cost, warranty text) keeps its place in the layout and waits for the data.

Photos:

- On hover a photo shows a magnifier.
- A click grows the photo into a viewer: the large photo in the centre, the other photos in a column on the left.
- Arrows and the keyboard move between photos. Escape closes only the viewer, and the photo goes back to its place in the mosaic.

Made to measure (the modular system):

- The product asks "Qual a tua viatura?".
- A vehicle the client has already made the part for shows its price, stock and "add to cart".
- "Outra viatura" opens a short form (make and model, year, notes) that prepares an email to the shop with the subject and body filled in (`mailto:`). No form is sent from the server, which keeps the decision not to have transactional email.

Phone:

- The panel is full screen, the photos slide sideways and a buying bar stays at the bottom.
- The viewer shows its thumbnails in a row at the bottom.

Rules:

- Everything visible goes through i18n, PT-PT and EN.
- Tokens and existing components only.
- No new production dependency.

## Options

Prototyped on 2026-11-26 and 2026-11-27, in three versions: a private page on the real colours, type and product photos (`../products/`), not in the repository. Six directions were considered:

| Option | What it does | For | Against |
|---|---|---|---|
| A. Expanded panel | The card grows into a panel over the shop | Keeps the shop's context; memorable | Scrolling inside a panel is tight on small laptops; needs a careful dialog |
| B. Side drawer | The product slides in from the right over 60% of the width | Light; quick to go from product to product | Little room for photos and details |
| C. Immersive page | A full-screen photo and a scroll story with a fixed buying bar | Premium, suits the flagship product | Too much for a tyre |
| D. Compatibility first | The page opens with "fits your bike" | Answers the rider's first question | Depends on the garage, which does not exist |
| E. Plain page | Two columns: photos and a fixed buying column | Simplest; needed anyway for the direct address | Leaves the shop |
| F. Made to measure | The buying column changes for a part made to measure | Fits how the modular system is sold | Only for that product family |

Chosen by the owner:

- **A** for every product. E is built anyway as the page behind the product's own address.
- **F** inside A for the modular system.

How it is built: intercepting routes together with a parallel route for the panel, following the "Modals" section of the bundled guides `01-app/03-api-reference/03-file-conventions/intercepting-routes.md` and `parallel-routes.md`. The morph uses React's `ViewTransition`, as in the bundled guide `01-app/02-guides/view-transitions.md`. All three guides were read on 2026-11-26 in Next.js 16.3.6.

Changed during the prototype:

- The traffic light became a dot inside a box with a coloured side bar.
- Financing was removed: Klarna in 3 instalments is listed among the payment methods.
- The viewer's thumbnails moved to the left.
- The list of vehicles already made was removed from under the vehicle choice.

## Not doing

- The customer garage and the "fits my bike" filter: a separate idea, kept on the branch `idea/customer-garage` until its flow starts. The page shows the supplier's compatibility as data, without filtering.
- A contact form sent by the server: no transactional email in the project. The quote is a prepared email.
- Financing as its own option.
- Reviews, related products, a wishlist.

## Assumptions to validate

- **Supplier compatibility arrives in a structured field.** Free text in the description cannot be shown as a list. Neither will a metafield or a tag: Shopify Collective carries neither into the LockMX store (`../integrations/shopify-setup.md`, "Products"). What Collective does carry, and whether the compatibility fits in it, is to verify. Validate with a real supplier product in the store (spec 005, T11).
- **The three stock states can be read from the store.**
  - Shopify has no "3 to 5 days" state: it needs a metafield or a rule agreed with the client and the supplier.
  - Reading quantities may need a Storefront inventory permission that the storefront does not have now.
- **The vehicles already made can be Shopify variants of one product,** with an option for the vehicle. Validate with the client.
- **Klarna in 3 instalments is available** to the client's store in Portugal through Shopify Payments. Not checked.
- **The panel is comfortable on a 1366 × 768 laptop.** Check on the real route.

## Open questions

- **The cart's shape:** where it opens (a drawer or a page), what it shows, and the Storefront permission to write carts, which the storefront does not have now (read-only by design, spec 005). To settle in the spec, from the official documentation.
- **The source of the shipping cost and time before checkout.** The Storefront API does not give them without a cart. Open in `project-brief.md`.
- **The warranty text:** from the client, with legal review.
- **The quote email address:** `crew@lockmx.com`, the contact address (`lib/site/contact.ts`), or another one. Ask the client.
- **Where the panel opens, and where the page:**
  - the cards of the shop listing (`ProductGrid`, `/shop`);
  - the featured products of the landing page (`FeaturedProducts`, `/`);
  - a product suggestion of the search bar (spec 005, T10 notes).

  The answer sets which routes are intercepted.
- Carried from spec 005, "Still open":
  - "Desde" for a product whose price varies (the prototype uses it for the made-to-measure product);
  - English product handles;
  - the sitemap;
  - pagination past 250 products.

## Outcome

Spec `../specs/007-product-pages.md` (approved by the owner on 2026-11-27). Later changes are recorded there: the stock texts promise no delivery time (decision 11) and the payment methods, Klarna among them, are the owner's list (open point 3).
