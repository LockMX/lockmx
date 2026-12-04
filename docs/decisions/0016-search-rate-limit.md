# 0016. Rate limit of the search suggestions and the cart in the hosting firewall

- Status: accepted (owner, 2026-11-24), while the site is hosted on Vercel (ADR 0007). The numbers of the rule were set by the owner with spec 005, T10. The owner created the rule in the Vercel project on 2026-11-25 and checked by hand that it fired. Widened to the cart by the owner on 2026-11-30 (spec 007, open point 7) and changed in the dashboard on 2026-12-01, when spec 007 was merged; checked the same day (below).
- Date: 2026-11-24, amended 2026-11-30 and 2026-12-01

## Context

The search bar of the shop asks `GET /api/search` for suggestions while the visitor types (spec 005, T10). It is the first endpoint of ours that a visitor can call many times a minute, and each call is a request to the Shopify Storefront API made with the private token. A limit per address of origin caps what one script can send through it.

The browser sends a request only after a pause of 250 ms in typing and cancels the one before, so a person typing a word sends one or two requests and a search of several words two to five. Answers are cached for 5 minutes by what is sent (lower case), so repeated texts do not reach Shopify again.

The project has no database (ADR 0014), so a limit written in our code would need a place for its counters. The Vercel Hobby plan allows one rate limiting rule per project, and this rule uses it.

The cart (spec 007) adds two more ways in, each a request to Shopify with the private token:

- the cart actions, Server Actions that create and change carts on Shopify for any visitor (`apps/web/src/server/shop/cart-actions.ts`). A Server Action "runs as a POST request against the page that invokes it", so it has no path of its own; the browser sends it with the header `next-action` (`ACTION_HEADER` in Next.js 16.3.6). Since spec 008, `applyCartConsent` (`apps/web/src/server/shop/consent-actions.ts`), which only rewrites the cart cookie and calls no Shopify, is the other Server Action, under the same header;
- `GET /api/cart/count`, asked once per page for the header, which reads the cart on Shopify when the visitor has one.

A person changing a cart sends a few requests a minute: quantities are sent 400 ms after the last change.

## Decision

The limit is a rate limiting rule of the Vercel Web Application Firewall, in front of the application. No counter, no code and no dependency in this repository.

The rule, to be created in the dashboard of the Vercel project by the owner (a change to an external service):

| Field | Value |
|---|---|
| If | request path equals `/api/search` and method equals `GET`, **or** request path equals `/api/cart/count` and method equals `GET`, **or** request header `next-action` exists |
| Then | Rate Limit, fixed window |
| Time window | 60 seconds |
| Request limit | 100 |
| Key | IP |
| Action over the limit | Deny (403) |

Why 100 a minute: a person sends a few requests per search, so 100 leaves room for many searches a minute and for several people behind one shared address (a mobile carrier, an office), and still stops a script. The owner raised it from the 60 first proposed (2026-11-24).

Widened on 2026-11-30 (owner): the one rule of the Hobby plan covers the cart too, with the same numbers, a budget per address shared by search and cart. A very busy person in one minute sends about 20 counts (pages), 30 searches and 20 cart changes, about 70. The rule proposed on 2026-11-30 joined the three conditions only with OR; as the owner created it on 2026-12-01, each path keeps "method equals `GET`" with AND, and the three groups are joined with OR. The header group takes any method.

Checked on 2026-12-01, from one address, in under 20 seconds: a probe and 45 requests to `/api/cart/count`, 45 to `/api/search` and 30 POSTs to `/pt` with a `next-action` header. The first 100 were answered by the application and every later one by the firewall with 403, so the three groups share one counter per address, which the documentation does not say. A minute later the address was answered again.

Over the limit the firewall answers 403 itself. In the dashboard a rule takes one action, so Log and Deny cannot be combined, and the default 429 asked for the Pro plan (owner, 2026-12-01; not found in the documentation read). The search bar treats the 403, like any failure, as no suggestion. The header then shows no count, as for any failed answer. A 403 to a Server Action makes the action reject in the browser (`server-action-reducer.js` of Next.js 16.3.6 throws on any answer that is not RSC); the cart's buttons catch it and say the store could not be reached (`apps/web/src/components/site/reach-cart.ts`). The cookie banner ignores a rejected `applyCartConsent`: the choice is saved in the browser and the next cart write applies it (`cookie-consent.tsx`). The listing (`/shop?q=`) is a page, not this endpoint, and is not under this rule.

The rule is not in the repository: the page on custom rules says `vercel.json` supports only the `challenge` and `deny` actions. This table is its record.

## Alternatives considered

| Option | Why not |
|---|---|
| A counter in code: Amazon DynamoDB, Upstash Redis or Supabase | DynamoDB needs the AWS SDK (a new production dependency) and credentials on the hosting; Upstash is a new account, processor and dependency for what the hosting already gives; on the Supabase free plan "Free projects are paused after 1 week of inactivity". |
| A counter in the memory of the server | Does not work: each serverless instance has its own memory. |
| Calling Shopify from the browser with a public token | No endpoint of ours to limit, but a second token in the page and Shopify's limits for public tokens were not verified. Not researched further. |
| No limit | The endpoint would let a script use our token at will. |

## Consequences

- This takes the single rule of the Hobby plan; Pro allows 40. The commercial use risk of Hobby is recorded in ADR 0007.
- The limit exists only where the rule is published: the page on custom rules says publishing applies the changes "to your production deployment"; whether preview deployments are covered was not verified.
- "Rate limit counters are tracked on a per-region basis", so traffic from several regions can exceed the limit of one.
- People behind one shared address share the limit, and since 2026-11-30 a visitor's searches, cart changes and cookie choices share it too.
- A new Server Action anywhere in the site falls under this rule through its `next-action` header.
- It cannot be tested locally or in CI. It is checked by hand after publishing, by sending more than 100 requests in a minute from one address (2026-12-01, above). The Log phase the Vercel page advises was skipped: with one action per rule, Log would leave the endpoints without a limit.
- Persistent actions (blocking the address for a time after the limit) are for Pro and Enterprise and are not used.
- If the hosting changes (ADR 0007), the limit has to be rebuilt before the move.

## Sources

- Vercel WAF rate limiting, https://vercel.com/docs/vercel-firewall/vercel-waf/rate-limiting (page last updated 2026-08-28, read 2026-11-24): on Hobby and Pro, fixed window from 10 seconds to 10 minutes, keys IP and JA4 digest; 1 rule per project on Hobby, 40 on Pro; 1,000,000 allowed requests included on Hobby, usage-based on Pro; the default action answers 429; counters per region.
- Vercel WAF custom rules, https://vercel.com/docs/vercel-firewall/vercel-waf/custom-rules (page last updated 2026-09-10, read 2026-10-13): conditions on path and method, publishing to the production deployment, the Log action first, `vercel.json` actions, persistent actions.
- Supabase pricing, https://supabase.com/pricing; Amazon DynamoDB on-demand pricing, https://aws.amazon.com/dynamodb/pricing/on-demand/; Upstash Redis pricing, https://upstash.com/pricing/redis (all read 2026-10-13).
- Next.js bundled docs 16.3.6, `01-app/02-guides/backend-for-frontend.md`, "Rate limiting" (read 2026-10-13): "In addition to code-based checks, enable any rate limiting features provided by your host."
- Spec 005, T10 notes, for the behaviour of the search bar and the cache.
- For the 2026-11-30 change: Vercel WAF rule configuration, https://vercel.com/docs/vercel-firewall/vercel-waf/rule-configuration (page last updated 2025-04-21, read 2026-11-30): the "Request Header" parameter, the "Exists" operator, conditions joined with AND or OR; rate limiting and custom rules pages read again the same day (1 rule per project on Hobby; window from 10 s to 10 min). Next.js bundled docs 16.3.6, `01-app/02-guides/server-actions.md` ("A Server Action runs as a POST request against the page that invokes it"), and `ACTION_HEADER = 'next-action'` in `next/dist/client/components/app-router-headers.js`. Spec 007, open point 7.
- For the 2026-12-01 change: the Vercel dashboard as the owner saw it on 2026-12-01 (one action per rule; the 429 action asking for Pro), and the check described above.
