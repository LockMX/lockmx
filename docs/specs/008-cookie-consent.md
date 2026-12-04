# 008. Cookie consent and the cookie policy

- Status: approved by the owner on 2026-12-04. In progress: T1 to T7 done on 2026-12-04; T8 waits for the client's GA4 property.
- Idea: `../ideas/cookie-consent.md`
- Decisions: `../decisions/0017-cookie-consent.md`

## Objective

A visitor chooses which cookies the site may set before any cookie that needs consent is set, can change the choice from every page, and can read which cookies the site uses and why. After this spec:

- a banner asks on the first visit, with "accept all", "refuse all" and "choose" given the same weight, and with nothing pre-ticked;
- the choice is kept in `lockmx_consent` for 6 months;
- the cart cookie lasts the browser session, or 30 days with consent;
- a button in the footer reopens the banner on every page;
- `/cookies` is the cookie policy in PT-PT and EN, built from the same list of cookies the code sets.

## Out of scope

- **Google Analytics 4 at the first release of the banner.** The GA4 property waits for the client: creating it needs the client's Google account, which needs the client present for a phone check (owner, 2026-12-04). The banner ships without an analytics choice, because asking consent for a purpose with nothing behind it is not informed consent. GA4 is the last task (T8). It adds the purpose, raises the consent version, and so asks again (ADR 0017, decision 2).
- Shopify's checkout cookies and Shopify's Customer Privacy API (ADR 0017, consequences): stated as open, not built.
- A server record of consent: the project has no database (ADR 0017, consequences). It goes to the legal review.
- The privacy policy's mention of cookies and of Google Analytics: it goes to the legal review (open points 2 and 3).

## Decisions taken with the owner

1. **Three purposes, two at first** (ADR 0017, decision 1):
   - Necessary: always on;
   - Remember the cart: asked;
   - Analytics: asked, added by T8.
2. **The choice is kept for 6 months**, then the banner asks again (owner, 2026-12-02).
3. **GA4's cookies keep their default life of 2 years** (owner, 2026-12-02). Used by T8.
4. **Without consent the cart lasts the browser session** (owner, 2026-12-01).
5. **The banner and the policy ship before GA4** (owner, 2026-12-04). This branch is merged with T1 to T7, and T8 is done later on `feat/008-cookie-consent-t8`, as `../workflow.md` describes for a task that waits on someone outside the project.
6. **The policy text is drafted by the team** from the inventory, in PT-PT and EN. The owner then edits it, and the legal review follows (owner, 2026-12-01 and 2026-12-04). This replaces "the owner writes the cookie policy" in `../../AGENTS.md`.

### Proposals approved with the spec

7. **`lockmx_consent`, the cookie.**
   - **Value.** A short, URL-safe text with the consent version, one flag per purpose of that version, and the date of the choice (year, month and day). The format is fixed in T1.
   - **Attributes.** Path `/`, `SameSite=Lax`, `Max-Age` of 184 days (the longest six months).
   - **`Secure`** only when the page is served over `https:`. Over `http://localhost`, WebKit drops a `Secure` cookie, as with the cart cookie (`cart-session.ts`).
   - **Not `HttpOnly`,** because the browser writes it.
8. **The server trusts nothing in it.** One parser, used by the browser and the server, accepts only:
   - the current version;
   - the exact shape;
   - a date that is not in the future and is less than 6 calendar months old.

   Anything else means "no choice": the banner shows, and the cart cookie is a session cookie.
9. **The cart cookie follows the choice through a Server Action.** `lockmx_cart` is `HttpOnly`, so the browser cannot change its life.
   - When the visitor saves a choice, the banner calls a Server Action that rewrites an existing `lockmx_cart` with no `Max-Age` (session) or with 30 days.
   - Each later write of the cart cookie reads `lockmx_consent` and chooses the same way.
   - The Server Action carries the `next-action` header, so it counts in the firewall rule (ADR 0016) like the other cart actions.
10. **The banner is not a dialog.**
    - It is a labelled region at the bottom of the screen. It does not cover the page or block it (no cookie wall, EDPB 05/2020, paragraphs 39 to 41) and does not trap the focus.
    - It shows after hydration when the parser finds no valid choice. The pages stay static.
    - The first layer has a short text, a link to `/cookies` and the three buttons, using the design system's `Button`, with equal weight.
    - "Choose" opens the second layer in the same region: one `Switch` per purpose, Necessary shown on and disabled, and "Save".
    - After saving, the region closes and the focus goes back where it was.
11. **The footer's "Cookie settings" is a button, not a link,** in its own small client component. It reopens the banner on the second layer, showing the current choice.
12. **The cookie list is code.** One list in `src/lib/consent/` names each cookie the site sets: name, purpose, provider, first or third party, and lifetime. The policy page renders its table from that list, in both languages. A test checks that the list holds exactly the cookies the code writes (the `CART_COOKIE` and `CONSENT_COOKIE` constants, and later GA4's).
13. **The end-to-end tests set a valid `lockmx_consent`** before each test that is not about the banner. The banner then stays out of the existing tests' way, and the banner's own tests start without it.

## Open points

1. Shopify's checkout, on Shopify's domain, sets its own cookies and may show its own banner. Whether this site's choice can be passed to it (the Customer Privacy API) is not researched (ADR 0017).
2. Whether the visitor's own cookie is enough proof of consent, without a server record (EDPB 05/2020, paragraph 108): legal review.
3. The privacy policy names neither cookies nor, after T8, Google Analytics and Google's role: legal review.
4. The policy text is a draft until the owner's edits and the legal review (decision 6).
5. The GA4 property and its measurement ID: wait for the client (T8).

## Sources

Read for the decisions: the sources of ADR 0017 and `../ideas/cookie-consent.md`.

Next.js 16.3.6 bundled docs, read 2026-11-27 for spec 007 and again at the start of T2: `01-app/03-api-reference/04-functions/cookies.md`. It says a cookie is set only in a Server Function or a Route Handler, and that a Server Action that sets a cookie re-renders the page in the same round trip.

Read at the start of the task that needs them, and cited in its notes:

- for T3 and T4: how the browser writes a cookie (`document.cookie`, attributes `Max-Age`, `SameSite`, `Secure`), MDN;
- for T5: Shopify's privacy policy URL, linked from the policy;
- for T8: Google's consent mode guide and `next/script`.

## Working branch

`feat/008-cookie-consent`, from `main` at `0a22503`. T8 is done on `feat/008-cookie-consent-t8`, from `main` after this branch is merged.

## Conventions for every task

- Write the test first and see it fail.
- All visible text goes through the dictionaries (`src/server/i18n/messages/`), in PT-PT and EN.
- Use the design system components and tokens only (`../design/`).
- Keyboard and screen reader: every control is reachable and named. The banner is announced as a labelled region.
- Definition of done: `../workflow.md`.

## Tasks

### T1. The consent model

- Description:
  - Add the purposes and version 1 (Necessary, Remember the cart).
  - Add `CONSENT_COOKIE = "lockmx_consent"` and its attributes (decision 7).
  - Add `encodeConsent` and `parseConsent` (decision 8). They take the date as an argument, so tests do not depend on the clock.
  - Plain TypeScript with no browser or server API, so both sides import it.
- Planned files: `apps/web/src/lib/consent/consent.ts`, `consent.test.ts`.
- Acceptance criteria:
  - an encoded choice parses back to itself;
  - `parseConsent` returns "no choice" for:
    - an empty value;
    - another version;
    - extra or missing flags;
    - a malformed date;
    - a future date;
    - a date 6 calendar months old or older;
  - a choice made the day before the 6 months end is still valid.
- Tests: unit tests for each criterion.
- Commit: `feat: add the cookie consent model`

### T2. The cart cookie follows the choice

- Description:
  - Change `cartCookieOptions(host)` into `cartCookieOptions(host, rememberCart)`: no `maxAge` without consent, 30 days with it.
  - `saveShopifyCart` and `saveExampleCart` read `lockmx_consent` through `parseConsent`.
  - Add the Server Action `applyCartConsent()`. It rewrites an existing `lockmx_cart` with the right life and does nothing when there is no cart.
  - Update the comment in `cart-session.ts` that points to spec 007's open point 6.
- Planned files: `apps/web/src/server/shop/cart-session.ts`, its tests, `apps/web/src/server/shop/cart-actions.ts` (or a new `consent-actions.ts`), its tests.
- Acceptance criteria:
  - without a valid choice, the cart cookie has no `Max-Age` or `Expires`;
  - with "remember the cart", it has 30 days;
  - `applyCartConsent` with a cart rewrites the cookie with the same value and the new life;
  - without a cart, it sets nothing;
  - the localhost rule for `Secure` is kept.
- Tests: unit tests of the options and of the action, with `next/headers` mocked as the existing cart tests do.
- Commit: `feat: keep the cart cookie for the session without consent`

### T3. The consent banner

- Description:
  - A client component, `CookieConsent`, in the marketing layout (decision 10).
  - It reads `lockmx_consent` after hydration and shows when there is no valid choice.
  - Each button writes the cookie (decision 7) and then calls `applyCartConsent`.
  - Its text goes in a new `cookieConsent` dictionary group, in PT-PT and EN.
  - The end-to-end fixture of decision 13 is added in the same task, so the existing tests keep passing.
- Planned files:
  - `apps/web/src/components/site/cookie-consent.tsx` and its test;
  - `apps/web/src/app/[lang]/(marketing)/layout.tsx`;
  - the dictionaries;
  - `apps/web/e2e/` (the fixture, and the specs that import it).
- Acceptance criteria:
  - no valid choice: the region shows, named, with three buttons of equal weight and a link to `/cookies`;
  - "Refuse all" and "Accept all" each write the matching choice, call the action once, and close the region;
  - "Choose" shows one switch per purpose: Necessary on and disabled, the others off;
  - "Save" writes what is switched on;
  - a valid choice: the region does not show;
  - the page behind stays usable while the region is open.
- Tests: component tests (Testing Library) for each criterion. The existing end-to-end suite passes with the fixture.
- Commit: `feat: ask for cookie consent`

### T4. Change the choice from the footer

- Description:
  - A "Cookie settings" button in the footer's legal column (decision 11).
  - It opens the banner on the second layer, with the switches showing the current choice.
  - Saving rewrites the cookie and calls `applyCartConsent`.
- Planned files:
  - `apps/web/src/components/site/cookie-settings-button.tsx` and its test;
  - `site-footer.tsx` and its test;
  - the shared open state (a small client context or event, like `cart-count.ts`);
  - the dictionaries.
- Acceptance criteria:
  - the button shows on every public page;
  - it opens the second layer with the saved choice;
  - turning "Remember the cart" off and saving gives a session cart cookie;
  - withdrawing takes no more steps than giving consent (EDPB 05/2020, paragraphs 113 and 114).
- Tests: component tests. The footer test checks for the button.
- Commit: `feat: change the cookie choice from the footer`

### T5. The cookie policy page

- Description:
  - Replace the placeholder of `/cookies` with the policy:
    - an introduction: what a cookie is, and the law in plain words;
    - the table built from the cookie list (decision 12);
    - how to change the choice (the footer button);
    - how to delete cookies in the browser;
    - Shopify's checkout and its own policy (link verified in the task);
    - the contact `privacy@lockmx.com`, as in the privacy policy;
    - the date of the last change.
  - The text is the team's draft (decision 6), in PT-PT and EN.
  - The page is indexed and in the sitemap, like the other policies.
- Planned files:
  - `apps/web/src/lib/consent/cookies.ts` and its test (the list, and its check against the constants);
  - `apps/web/src/server/site/policies/cookie-policy.pt.ts` and `.en.ts` (the prose, as `PolicyDocument`);
  - `apps/web/src/app/[lang]/(marketing)/cookies/page.tsx`;
  - `apps/web/src/lib/site/public-paths.ts`, the sitemap;
  - the dictionaries;
  - `apps/web/e2e/legal-pages.spec.ts`, `policy-pages.spec.ts`.
- Acceptance criteria:
  - `/pt/cookies` and `/en/cookies` show the policy and a table row for `lockmx_cart` and one for `lockmx_consent`, each with its purpose and lifetime;
  - the page is no longer a placeholder (not `noindex`, in the sitemap);
  - the list test fails if a cookie constant is added without a list entry.
- Tests: unit test of the list. End-to-end tests updated: the sitemap test keeps only `company`, and the policy pages test covers `cookies`.
- Commit: `feat: publish the cookie policy`

### T6. End-to-end tests of the consent flow

- Description: Playwright tests without the fixture, in the three engines.
- Planned files: `apps/web/e2e/cookie-consent.spec.ts`.
- Acceptance criteria:
  - **First visit:**
    - the banner shows;
    - no `lockmx_cart` and no `lockmx_consent` exist before a choice.
  - **"Refuse all":**
    - the banner closes;
    - `lockmx_consent` is set;
    - adding to the cart sets `lockmx_cart` as a session cookie (`expires` of -1);
    - the banner stays closed on the next page.
  - **"Choose", then "Remember the cart", then "Save":**
    - after adding to the cart, `lockmx_cart` expires in about 30 days.
  - **The footer button:**
    - it reopens the banner;
    - turning the cart off makes the existing cart cookie a session cookie.
  - The banner is reachable and usable with the keyboard alone.
- Tests: this file.
- Commit: `feat: test the cookie consent flow end to end`

### T7. Documentation

- Description: Update the documents the decisions change.
  - `../compliance/cookies.md`:
    - the inventory with `lockmx_consent`, and `lockmx_cart`'s new lifetime;
    - the "Open" section settled by ADR 0017.
  - Spec 007, decision 17: amended by ADR 0017.
  - ADR 0017, consequences: analytics comes in a later version (T8).
  - `../../AGENTS.md`, "Current state": spec 008, and decision 6.
  - `../runbooks/launch.md`: the cookie line, with the open points left.
  - `../architecture.md`: `src/lib/consent/`.
  - A new checklist, `../checklists/06-cookie-consent.md`.
- Planned files: the files above.
- Acceptance criteria: no document says the cookie consent is still to decide, or that the cart cookie lasts 30 days with no condition.
- Tests: no tests (documentation).
- Commit: `docs: record the cookie consent`

### T8. Google Analytics 4 (waits for the client)

- Description:
  - Add the Analytics purpose and raise the consent version to 2, so the banner asks again.
  - After consent, load the Google tag with `next/script`, in basic consent mode: defaults `denied` before `config`, then `update` to `granted`.
  - On withdrawal: `update` to `denied`, no tag on later pages, and the `_ga` and `_ga_<id>` cookies of the site's domain removed.
  - The measurement ID comes from `NEXT_PUBLIC_GA_MEASUREMENT_ID`. Without it, no Analytics purpose is offered.
  - Add `_ga` and `_ga_<id>` (2 years, decision 3) to the cookie list, the inventory and the policy.
- Planned files: written when the task starts, from Google's consent mode guide and `next/script` read then.
- Acceptance criteria:
  - no request to Google and no `_ga` cookie before consent;
  - the tag loads after consent;
  - withdrawal removes the cookies;
  - a version 1 choice is asked again.
- Tests: unit tests, and end-to-end tests that block and count requests to Google's domains.
- Commit: `feat: load google analytics after consent`

## Notes from the implementation

- T1: the value is `<version>.<flags>.<YYYYMMDD>`, one `1` or `0` per purpose asked for, the day in UTC (for example `1.1.20261204`). A month is whole when its day comes round again; a choice of 31 August lasts to the end of February.
- T2: the action is `applyCartConsent` in `apps/web/src/server/shop/consent-actions.ts`; the rewrite is `applyConsentToCart` in `cart-session.ts`. ADR 0016's rule matches any `next-action` header, so it counts the new action.
- T3: MDN's `Document.cookie` and `Set-Cookie` pages read on 2026-12-04 for the write (`apps/web/src/lib/consent/consent-browser.ts`). The banner gives the focus back to the element it came from when it entered the region. A failed `applyCartConsent` leaves the choice saved; the next write of the cart applies it.
- T4: the footer's request is a browser event (`apps/web/src/lib/consent/cookie-settings.ts`). The second layer has only "Save", as decision 11 says: withdrawing and giving consent from the footer take the same three steps.
- T5: Shopify's privacy policy (`https://www.shopify.com/legal/privacy`, updated 2026-07-07) and cookie policy (`https://www.shopify.com/legal/cookies`, updated 2026-11-20) read on 2026-12-04; both apply to buyers at a store on Shopify. The list's test finds the cookies the code writes by scanning `src/` for `*_COOKIE` constants.
- T6: two changes to T3's banner came from these tests. It is rendered right after the skip link, so the keyboard reaches it before the page, and its layer is `--z-dialog`, above the product's buy bar on narrow screens. The product's "added" toast stays above it.
