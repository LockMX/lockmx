# Launch

The conditions the site and the shop must meet before `COMING_SOON` is removed and the shop takes real orders. It collects in one list what the specs, decisions, checklists and compliance files require (owner, 2026-12-01). The detail of each condition stays in the file it links to; this list is updated when a condition is met or added.

Mark a condition done with its date and who checked it.

## Legal and content

- [ ] **Company information page** (`/company`): the client's data. Spec 004, T7 (`../specs/004-landing-page.md`); what it must show: `../compliance/site-information-and-complaints.md`. The site cannot leave "coming soon" with the placeholder.
- [ ] **Cookie policy text and the open points of cookie consent**: the banner and `/cookies` are built (spec 008, T1 to T7, `../specs/008-cookie-consent.md`). Left: the owner's edits to the policy draft, then the legal review of it and of the spec's open points (Shopify's checkout and its own banner, the proof of consent without a server record, the privacy policy's mention of cookies). If Google Analytics ships before launch (T8), its cookies and Google's role are in that review too. The cookies the site sets: `../compliance/cookies.md`.
- [ ] **DL 24/2014, arts. 17.º and 4.º, n.º 1**: the current wording confirmed in the Diário da República, which also settles the alínea (n) or p)) of the no-withdrawal information. Until then the no-withdrawal notice of the product pages is provisional. `../compliance/returns-and-withdrawal.md` ("Open"), spec 007, open point 5.
- [ ] **Return policy**: the discrepancies with the law settled with the client and the text changed. `../compliance/returns-and-withdrawal.md`.
- [ ] **Legal review** of the site's texts by whoever is responsible for the legal side of the client's business. `../compliance/README.md`.
- [ ] **Shipping cost visible before checkout**: zones, costs and carriers from the client. `../ideas/project-brief.md`, spec 007, open point 4.
- [ ] **The landing page's product types** match what the shop sells at launch. Spec 004, "Copy", decision 4.

## Store (Shopify)

- [ ] **Store setup**: Markets, taxes, shipping, Shopify Payments, the policies in both languages, the order emails (arbitration centres and the right of withdrawal), checkout branding and certified invoicing. `../integrations/shopify-setup.md`, "Setting up the store (Shopify admin)", steps 3 to 10.
- [ ] **Collection handles** set: each becomes `/shop/<handle>`. `../integrations/shopify-setup.md`.
- [ ] **Store password removed**, then the checkout's language verified and one real order placed through the site. `../integrations/shopify-setup.md`, `../checklists/05-product-pages.md`.
- [ ] **Checkout domain** (a subdomain such as `checkout.lockmx.com`) and its DNS, researched again first. `../integrations/shopify-setup.md`, "Checkout domain and launch".
- [x] **Payment methods** shown on the product pages are available in the store: confirmed by the owner on 2026-12-01. Spec 007, open point 3.
- [ ] **Supplier products** (spec 005, T11; spec 007, T13): whether the shop launches before them is not decided.

## Site and hosting

- [x] **Shopify variables** (`SHOPIFY_STORE_DOMAIN`, `SHOPIFY_PRIVATE_ACCESS_TOKEN`) set in the Vercel deployment: owner, 2026-12-01. Spec 005, decision 5.
- [x] **Firewall rate limit** on the search suggestions and the cart, checked on 2026-12-01. `../decisions/0016-search-rate-limit.md`.
- [ ] **Real Safari** on an iPhone or a Mac: Playwright's WebKit is the engine, not Safari. `../decisions/0013-e2e-test-runner.md`, `../checklists/05-product-pages.md`.
- [ ] **Hosting plan**: Hobby does not allow commercial use, and the risk grows once the shop takes payments. `../decisions/0007-application-hosting.md`.
- [ ] **Coming soon removed**: the `COMING_SOON` variable, the `coming-soon` route, the `ComingSoon` component and its dictionary keys. `../architecture.md`, "Coming soon switch".

## To confirm with the client

Not conditions, but answers the launch texts depend on:

- The stock lines (spec 007, open point 2).
- American Express, accepted by the store but not in the list shown (spec 007, open point 3).
