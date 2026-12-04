# 0017. Cookie consent built in the site

- Status: accepted (owner, 2026-12-02)
- Date: 2026-12-01

## Context

Portuguese law (Lei 41/2004, art. 5.º) requires prior consent before anything is stored on or read from a visitor's device. The exception is what is strictly necessary for a service the visitor asked for. The sources and what they say are in `../ideas/cookie-consent.md`. The owner decided on 2026-11-30 and 2026-12-01:

- consent is built in this project, with no third-party tool;
- Google Analytics 4 (GA4) is used, and needs consent;
- without consent, the cart cookie lasts the browser session. A cart cookie is exempt only for a session or a few hours (WP194).

Constraints from the code:

- **Static pages.** The public pages are static. Spec 007 keeps the cart count in the browser so they stay static.
- **The cart cookie is written on the server.** `lockmx_cart` is written by the cart's Server Actions (`apps/web/src/server/shop/cart-session.ts`), so they must know the visitor's choice when they write it.
- **No database.** The project has none (ADR 0014), so nothing can be stored per visitor on the server.

## Decision

1. **Purposes.**

   | Purpose | Asked | Covers |
   |---|---|---|
   | Necessary | No, always on | `lockmx_cart` for the browser session; the cookie that keeps the choice |
   | Remember the cart | Yes | `lockmx_cart` kept for 30 days |
   | Analytics | Yes | GA4 and its cookies (`_ga`, `_ga_<id>`) |

   Nothing is pre-ticked. The first layer has "accept all", "refuse all" and "choose", with the same weight. The site works the same for a visitor who refuses everything, and is usable while the banner is open: there is no cookie wall.
2. **The choice is kept in a first-party cookie, `lockmx_consent`.**
   - It holds the version of the purposes, the answer for each purpose and the date.
   - The browser writes it, so it is not `HttpOnly`. It is `Secure` and `SameSite=Lax`, with path `/`.
   - The cart's Server Actions read it to choose the life of `lockmx_cart`.
   - A cookie that keeps the visitor's preferences about the service counts as essential (EDPB taskforce, paragraph 30).
   - When the version changes, because a purpose is added, the banner asks again (EDPB 05/2020, paragraph 90).
   - The choice is kept for 6 months; after that the banner asks again (owner, 2026-12-02). No source read gives a number: the EDPB asks to refresh consent "at appropriate intervals" (05/2020, paragraph 111).
3. **The banner is a client component** that reads `lockmx_consent` after hydration, like the cart count, so the pages stay static.
   - It shows when there is no valid choice.
   - The same component opens from a link in the footer, on every page, to change or withdraw the choice.
   - All its text goes through the dictionaries.
4. **GA4 in Google's basic consent mode.** The Google tag is not loaded until the visitor accepts analytics, so nothing is sent to Google before that.
   - It is loaded with `next/script` (part of Next.js), only from the client component, once analytics is granted.
   - Defaults are set to `denied` before the tag's `config`, as Google's guide orders, and then updated to `granted`.
   - When the visitor withdraws: consent is updated to `denied`, the tag stops loading on later pages, and the `_ga` cookies of the site's domain are removed.
   - The measurement ID is public (it is in the page), so it can be a `NEXT_PUBLIC_*` variable.
5. **The cart cookie follows the choice.** `cart-session.ts` writes `lockmx_cart` with no expiry (a session cookie) unless "remember the cart" is granted, and with 30 days when it is. When the choice changes, the existing cookie is rewritten. This amends spec 007, decision 17.
6. **The cookie policy page** (`/cookies`) is built from the same data as the purposes and the inventory (`../compliance/cookies.md`), in PT-PT and EN. A test checks that every cookie the code sets is listed.

## Alternatives considered

| Option | Why not |
|---|---|
| A consent platform (Termly and similar) | The owner chose to build it (2026-11-30). It would also be a third-party script and a processor. |
| The choice in `localStorage` | It is not sent to the server, so the cart's Server Actions could not choose the cookie's life without another request. It is storage on the device all the same. |
| `@next/third-parties` (`GoogleAnalytics`) | A new production dependency for one script, which `next/script` already loads. |
| Google Tag Manager | A second Google product and a container to manage, for one tag. |
| Advanced consent mode | The Google tag loads before consent and sends "measurements without cookies" while consent is denied. Whether that is allowed under art. 5.º was not researched, so it is avoided. |
| The banner rendered on the server from the cookie | Every page would become dynamic. |

## Consequences

- Analytics comes in a later consent version. The banner ships with Necessary and Remember the cart (version 1); spec 008, T8, adds Analytics as version 2 when the client's GA4 property exists, and the version change asks every visitor again (owner, 2026-12-04).
- GA4 measures only visitors who accept analytics, so its numbers undercount.
- A visitor who refuses keeps a cart only while the browser is open.
- One more cookie, `lockmx_consent`, in the inventory and the policy.
- **No server record of consent.** Without a database, the proof is the visitor's own cookie (version and date), and the text shown at each version is in git history. EDPB 05/2020 (paragraph 108) gives a session record as an example; whether this is enough goes to the legal review (`../runbooks/launch.md`).
- **The privacy policy** has to name Google Analytics and Google's role (processor or joint controller), which is not researched yet. It goes to the legal review.
- **Shopify's checkout**, on Shopify's domain, sets its own cookies and may show its own banner. Passing this choice to it (Shopify's Customer Privacy API) is not researched; the spec states it as open.
- GA4's cookies keep their default life of 2 years (owner, 2026-12-02). It can be set in GA4's admin, from "immediately" to 25 months.
- The GA4 property is created by the owner. An Analytics account is "a collection of properties whose data is owned by a single legal entity" (Google, answer 9679158, read 2026-12-02), so whose account holds it is a point for the legal review.

## Sources

- Lei n.º 41/2004, arts. 5.º, 14.º and 15.º, PGDL consolidated text, https://www.pgdlisboa.pt/leis/lei_mostra_articulado.php?nid=707&tabela=leis (read 2026-12-01). The Diário da República pages came back empty.
- Article 29 Working Party, Opinion 04/2012 on Cookie Consent Exemption (WP194), https://ec.europa.eu/justice/article-29/documentation/opinion-recommendation/files/2012/wp194_en.pdf (read 2026-12-01): sections 2.3, 2.4, 3.1, 4.3, 5.
- EDPB, Report of the work undertaken by the Cookie Banner Taskforce (17 January 2023), https://www.edpb.europa.eu/system/files/2023-01/edpb_20230118_report_cookie_banner_taskforce_en.pdf (read 2026-12-01): paragraphs 7, 8, 10, 13, 14, 18, 24, 26, 30, 32, 34.
- EDPB Guidelines 05/2020 on consent, version 1.1, https://www.edpb.europa.eu/system/files/documents/files/file1/edpb_guidelines_202005_consent_en.pdf (read 2026-12-01): paragraphs 39 to 44, 84, 86, 90, 104 to 114.
- Google, consent mode setup, https://developers.google.com/tag-platform/security/guides/consent, and overview, https://developers.google.com/tag-platform/security/concepts/consent-mode (read 2026-12-01): the consent types; `gtag('consent', 'default', ...)` before any `config` or `event`; `update` for every change, including back to `denied`; basic mode blocks the tags until consent, advanced mode sends measurements without cookies while denied; consent mode does not save the choice.
- Google Analytics, "[GA4] Cookie usage on websites", https://support.google.com/analytics/answer/11397207 (read 2026-12-01): `_ga` and `_ga_<container-id>`, first party, 2 years by default, configurable from "immediately" to 25 months.
- Next.js 16.3.6 bundled docs, `01-app/02-guides/third-party-libraries.md` (read 2026-12-01): `@next/third-parties` and its `GoogleAnalytics` component.
- Google Analytics, "[GA4] Google Analytics account structure", https://support.google.com/analytics/answer/9679158, and "Set up Analytics for a website and/or app", https://support.google.com/analytics/answer/9304153 (read 2026-12-02): an account belongs to one legal entity; a separate account for a separate business.
- CNPD, diretrizes and orientações pages, https://www.cnpd.pt/decisoes/diretrizes/ (read 2026-12-01): no guidance on cookies found.
