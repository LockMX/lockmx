// Source: https://playwright.dev/docs/test-fixtures (overriding a built-in
// fixture). Spec 008, decision 13: every test that is not about the cookie
// banner starts with a valid choice, so the banner stays out of its way. The
// banner's own tests import `@playwright/test` directly. The fixture's
// callback is not called `use`, which the React hooks rule takes for React's.
import { test as base } from "@playwright/test";
import { CONSENT_COOKIE, encodeConsent } from "../src/lib/consent/consent";

export * from "@playwright/test";

export const test = base.extend({
  context: async ({ context, baseURL }, run) => {
    await context.addCookies([
      { name: CONSENT_COOKIE, value: encodeConsent({ cart: false }, new Date()), url: baseURL! },
    ]);
    await run(context);
  },
});
