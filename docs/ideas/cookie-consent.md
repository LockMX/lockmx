# Cookie consent

## Objective

Let visitors choose, before any cookie that needs consent is set, and tell them which cookies the site uses and why, in PT-PT and EN. Built in this project, with no third-party tool (owner, 2026-11-30). The cookie policy page (`/cookies`, a placeholder today) is part of this work (owner, 2026-12-01).

The owner first tried Termly, which builds the policy and the banner from a scan of the published site. The site is behind "coming soon", and the only cookie it sets appears after a visitor adds to the cart, so a scan would find nothing. The inventory in `../compliance/cookies.md` is kept from the code instead; a scan can still be run after launch, to compare.

## What applies

A technical record from the sources below, not legal advice. The texts are reviewed before launch (`../runbooks/launch.md`).

- **Portuguese law.** Lei n.º 41/2004, art. 5.º, as amended by Lei n.º 46/2012:
  - n.º 1: storing or reading information on the visitor's device needs "consentimento prévio", given "com base em informações claras e completas";
  - n.º 2 exempts the storage or access that only transmits a communication (alínea a)) or that is "estritamente necessário" to provide a service the visitor expressly asked for (alínea b));
  - the CNPD enforces art. 5.º (art. 15.º, n.º 1);
  - a breach is a contraordenação of 5,000 to 5,000,000 EUR for a company (art. 14.º, n.º 1, e)).

  Read in the PGDL consolidated text on 2026-12-01, which lists Lei 16/2022 as the latest change to the law and Lei 46/2012 as the only change to art. 5.º. The Diário da República pages came back empty, so the wording is confirmed there before launch, as `../compliance/README.md` requires.
- **The regulator.** No CNPD guidance on cookies was found on 2026-12-01. Its pages of diretrizes and orientações were read, and none is about cookies. The European opinions below are the reference.
- **What is exempt.** Article 29 Working Party, Opinion 04/2012 on Cookie Consent Exemption (WP194, 7 June 2012), read on 2026-12-01:
  - **Shopping carts.** "User-input" cookies are exempt, among them a cookie used "as a shopping cart" (3.1). But the summary limits the exemption to "the duration of a session or persistent cookies limited to a few hours in some cases" (5).
  - **Lifespan.** An exempt cookie "should have a lifespan that is in direct relation to the purpose it is used for" (2.3). A shopping basket may persist "for a couple of hours" so a visitor who closes the browser by mistake gets it back (2.3).
  - **Analytics.** First-party analytics cookies "are not exempt from consent" (5).
  - **Several purposes.** A cookie used for several purposes is exempt only if each purpose is (2.4).
  - **Doubt.** In case of substantial doubt, ask for consent (5).
- **How a banner must work.** EDPB, report of the Cookie Banner Taskforce, adopted 17 January 2023, read on 2026-12-01:
  - **Default.** "No cookies which require consent can be set without a consent", and consent is "a positive action" (paragraph 7).
  - **Refusal.** Most authorities hold a banner with a consent button but no refuse option on any layer to be an infringement (paragraph 8). Showing navigation without cookies from the first level is suggested (paragraph 13).
  - **Not valid.** Pre-ticked boxes (paragraph 10). Refusal only as a link in the text or outside the banner, without visual support (paragraph 14). A refuse button with unreadable contrast (paragraph 18).
  - **Legitimate interest** cannot be the basis for placing or reading cookies (paragraph 24).
  - **"Essential" means essential.** Classifying non-essential cookies as essential is a breach. Cookies that keep a visitor's preferences about a service "should be deemed essential" (paragraphs 26 and 30), which covers the cookie that stores the consent choice.
  - **Withdrawal** must be "as easy as to give consent" and available at any time, through an icon or a link in a visible, standard place (paragraphs 32 and 34).
- **Consent itself.** EDPB Guidelines 05/2020 on consent (version 1.1, 4 May 2020), read on 2026-12-01:
  - **Cookie walls.** Access to the site must not depend on accepting cookies (paragraphs 39 to 41).
  - **One consent per purpose** (paragraphs 42 to 44).
  - **No implied consent.** Scrolling or continuing to browse is not consent (paragraphs 84 and 86).
  - **A new purpose needs a new consent** (paragraph 90).
  - **Proof.** The controller must be able to show how and when consent was obtained, without collecting more than needed (paragraphs 104 to 108).
  - **Duration.** "There is no specific time limit in the GDPR for how long consent will last" (paragraph 110). The EDPB recommends refreshing it "at appropriate intervals" (paragraph 111).
  - **Withdrawal** is as easy as giving consent, through the same interface, without detriment (paragraphs 113 and 114).

## What the site sets now

`../compliance/cookies.md`: one cookie, `lockmx_cart`, first party, set only when the visitor adds to the cart, kept for **30 days** (spec 007, decision 17). By WP194 it is exempt as a cart cookie for a session or a few hours, not for 30 days.

Planned: Google Analytics 4, "loaded after cookie consent" (`project-brief.md`). Shopify's checkout, on Shopify's domain, sets its own cookies.

## Criteria

- Nothing that needs consent is stored or read before the visitor accepts it.
- Refusing takes one click on the first layer, with the same weight as accepting.
- The choice can be changed or withdrawn at any time from every page, for example a link in the footer.
- Consent per purpose, nothing pre-ticked.
- The policy page lists every cookie of the inventory, with purpose and lifetime, in both languages, from data the tests can check against the inventory.
- No third-party tool, no new production dependency unless justified.
- The banner follows the design system and its accessibility rules: keyboard, focus, contrast.
- The cart keeps working for a visitor who refuses everything.

## Options

**The cart cookie (`lockmx_cart`).**

| Option | For | Against |
|---|---|---|
| A. Keep 30 days and call it strictly necessary | No change | Against WP194's limit of a session or a few hours. Classifying it as essential would be the taskforce's "type I practice". |
| B. A short life without consent, 30 days only with consent | Within the exemption. The cart still works for a visitor who refuses. | The cart of a visitor who refuses is lost after the short life. Code change to spec 007, decision 17. |
| C. Ask consent for any cart cookie | Simplest legal reading | The cart does not work for a visitor who refuses, which fails a criterion |

Proposal: B. The short life is a session cookie or a few hours, to choose in the spec. The 30 days sit under a purpose such as "remember your cart".

**Where the choice is kept.** A first-party cookie that holds only the choice and its version, which the taskforce treats as essential (paragraph 30). It is read on the server, so pages that depend on it are rendered right. That needs care: pages are static today (spec 007 keeps the cart count in the browser for that reason). Alternative: `localStorage`, read only in the browser. It is not sent to the server, but it is also storage on the device under art. 5.º. To settle in the ADR.

**Analytics.** If GA4 comes at launch: load its script only after consent, and research Google's consent mode, GA4's cookies and their lifetimes, and Google as a processor or joint controller in the privacy policy. If it does not, the banner launches with the cart's purpose only and analytics joins it later.

**The policy text.** Data in the dictionaries or in `server/site/policies/`, like the other policies, built from the inventory. First draft by the team in PT-PT and EN, then the owner's edits, then the legal review.

## Open questions

1. ~~Is GA4 in place at launch?~~ Yes (owner, 2026-12-01).
2. ~~The cart cookie~~: option B, and without consent it lasts the browser session (owner, 2026-12-01).
3. ~~How long a consent is kept before asking again~~: 6 months (owner, 2026-12-02). No number in the sources read (EDPB 05/2020, paragraphs 110 and 111).
4. Shopify's checkout, on another domain, sets its own cookies and may show its own banner. Shopify's consent tools (the Customer Privacy API) are not researched: whether our choice can be passed to it.
5. The privacy policy (`apps/web/src/server/site/policies/`) does not mention cookies (checked 2026-12-01); whether it should point to the cookie policy goes to the legal review.

## Outcome

ADR 0017 (`../decisions/0017-cookie-consent.md`), accepted on 2026-12-02. Spec 008: `../specs/008-cookie-consent.md`.
