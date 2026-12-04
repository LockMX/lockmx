import { expect, test } from "./fixtures";

// The page that still waits for the company data of the client (spec 004,
// T7) only says it is being prepared. The policies with their text are in
// policy-pages.spec.ts.
const locales = [
  {
    path: "/pt",
    legalNavigation: "Legal",
    pending: "Em implementação",
    home: "Voltar ao início",
    pages: [
      { slug: "company", title: "Informação da empresa" },
    ],
  },
  {
    path: "/en",
    legalNavigation: "Legal",
    pending: "Under construction",
    home: "Back to home",
    pages: [
      { slug: "company", title: "Company information" },
    ],
  },
];

for (const locale of locales) {
  for (const legalPage of locale.pages) {
    const address = `${locale.path}/${legalPage.slug}`;

    test.describe(address, () => {
      test("is one click from the home page, in the footer", async ({ page }) => {
        await page.goto(locale.path);
        await page
          .getByRole("contentinfo")
          .getByRole("navigation", { name: locale.legalNavigation })
          .getByRole("link", { name: legalPage.title })
          .click();

        await expect(page).toHaveURL(new RegExp(`${address}$`));
        await expect(page.getByRole("heading", { level: 1 })).toHaveText(legalPage.title);
      });

      test("says it is being prepared, inside the shell, with a link home", async ({ page }) => {
        const response = await page.goto(address);

        expect(response?.status()).toBe(200);
        await expect(page.getByRole("banner")).toHaveCount(1);
        await expect(page.getByRole("contentinfo")).toHaveCount(1);
        await expect(page.getByRole("main").getByText(locale.pending)).toBeVisible();
        await expect(
          page.getByRole("main").getByRole("link", { name: locale.home }),
        ).toHaveAttribute("href", locale.path);
      });

      test("has its own title and is kept out of search engines", async ({ page }) => {
        await page.goto(address);

        await expect(page).toHaveTitle(`${legalPage.title} | LockMX`);
        await expect(page.locator('head meta[name="robots"]')).toHaveAttribute(
          "content",
          /noindex/,
        );
      });

      test("marks its footer link as the current page", async ({ page }) => {
        await page.goto(address);

        await expect(
          page
            .getByRole("contentinfo")
            .getByRole("navigation", { name: locale.legalNavigation })
            .getByRole("link", { name: legalPage.title }),
        ).toHaveAttribute("aria-current", "page");
      });
    });
  }
}

test("the sitemap does not list the page while it is a placeholder", async ({ request }) => {
  const xml = await (await request.get("/sitemap.xml")).text();

  expect(xml).not.toContain("/company<");
});

test("the footer does not scroll sideways at 320 px with the legal links", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto("/pt/company");

  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
});
