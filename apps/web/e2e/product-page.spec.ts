import { expect, test, type Locator, type Page } from "@playwright/test";

// The product address and the panel route (spec 007, T1), with example data.
// A click on a product opens it in a panel over the page; a reload or a shared
// link shows the full page.
const locales = [
  {
    path: "/pt",
    shop: "Loja",
    featured: "Produtos em destaque",
    products: "Produtos",
    search: "Pesquisar produtos",
    query: "pneu",
    close: "Fechar",
    notFound: "Página não encontrada",
    home: "Voltar ao início",
    product: { handle: "example-rear-tyre", title: "Pneu traseiro de exemplo" },
    featuredProduct: { handle: "example-helmet-support", title: "Suporte de exemplo para capacetes" },
  },
  {
    path: "/en",
    shop: "Shop",
    featured: "Featured products",
    products: "Products",
    search: "Search products",
    query: "tyre",
    close: "Close",
    notFound: "Page not found",
    home: "Back to home",
    product: { handle: "example-rear-tyre", title: "Example rear tyre" },
    featuredProduct: { handle: "example-helmet-support", title: "Example helmet support" },
  },
];

function panel(page: Page, title: string): Locator {
  return page.getByRole("dialog", { name: title });
}

function cardLink(page: Page, region: string, title: string): Locator {
  return page
    .getByRole("main")
    .getByRole("region", { name: region, exact: true })
    .getByRole("link", { name: title });
}

// Marks the window and a node of the page: a full load loses the first, a
// page that is mounted again loses the second.
async function markPage(page: Page) {
  await page.evaluate(() => {
    (window as unknown as { pageMark?: boolean }).pageMark = true;
    document.querySelector("main h1")?.setAttribute("data-page-mark", "");
  });
}

async function pageWasKept(page: Page): Promise<boolean> {
  return page.evaluate(
    () =>
      (window as unknown as { pageMark?: boolean }).pageMark === true &&
      document.querySelector("main h1[data-page-mark]") !== null,
  );
}

// Counts the view transitions the page starts.
async function countViewTransitions(page: Page) {
  await page.addInitScript(() => {
    const counted = window as unknown as { viewTransitions: number };
    counted.viewTransitions = 0;
    const start = Document.prototype.startViewTransition;
    if (!start) return;
    Document.prototype.startViewTransition = function (this: Document, ...args) {
      counted.viewTransitions += 1;
      return start.apply(this, args);
    } as typeof start;
  });
}

function viewTransitions(page: Page): Promise<number> {
  return page.evaluate(() => (window as unknown as { viewTransitions: number }).viewTransitions);
}

for (const locale of locales) {
  const productAddress = `${locale.path}/products/${locale.product.handle}`;
  const productUrl = new RegExp(`${productAddress}$`);

  test.describe(`${locale.path} product panel`, () => {
    test("opens from a card of the shop over the page, and back closes it with the page as it was", async ({
      page,
    }) => {
      await page.goto(`${locale.path}/shop`);
      await markPage(page);

      await cardLink(page, locale.products, locale.product.title).click();
      await expect(panel(page, locale.product.title)).toBeVisible();
      await expect(page).toHaveURL(productUrl);
      await expect(page.getByRole("heading", { level: 1 })).toHaveText([locale.shop]);

      await page.goBack();
      await expect(panel(page, locale.product.title)).toHaveCount(0);
      await expect(page).toHaveURL(new RegExp(`${locale.path}/shop$`));
      expect(await pageWasKept(page)).toBe(true);

      await page.goForward();
      await expect(panel(page, locale.product.title)).toBeVisible();
      expect(await pageWasKept(page)).toBe(true);
    });

    test("opens from a card of a section, the deepest page it opens from", async ({ page }) => {
      await page.goto(`${locale.path}/shop/tyres`);

      await cardLink(page, locale.products, locale.product.title).click();

      await expect(panel(page, locale.product.title)).toBeVisible();
      await expect(page).toHaveURL(productUrl);
    });

    test("opens from the featured products of the home page", async ({ page }) => {
      await page.goto(locale.path);

      await cardLink(page, locale.featured, locale.featuredProduct.title).click();

      await expect(panel(page, locale.featuredProduct.title)).toBeVisible();
      await expect(page).toHaveURL(
        new RegExp(`${locale.path}/products/${locale.featuredProduct.handle}$`),
      );
    });

    test("opens from a product suggestion of the search", async ({ page }) => {
      await page.goto(`${locale.path}/shop`);
      const field = page.getByRole("main").getByRole("combobox", { name: locale.search });

      await field.pressSequentially(locale.query);
      await page.getByRole("listbox").getByRole("option", { name: locale.product.title }).click();

      await expect(panel(page, locale.product.title)).toBeVisible();
      await expect(page).toHaveURL(productUrl);
    });

    test("the close button goes back to the page", async ({ page }) => {
      await page.goto(`${locale.path}/shop`);
      await cardLink(page, locale.products, locale.product.title).click();

      await panel(page, locale.product.title).getByRole("button", { name: locale.close }).click();

      await expect(panel(page, locale.product.title)).toHaveCount(0);
      await expect(page).toHaveURL(new RegExp(`${locale.path}/shop$`));
    });

    // The page behind the panel is inert, and the panel of a product has no
    // link of its own yet (T3): the history leaves it for another page, as
    // the back button's list does.
    test("leaving the panel for another page closes it", async ({ page }) => {
      const contact = `${locale.path}/contact`;
      await page.goto(contact);
      await page.getByRole("banner").getByRole("link", { name: locale.shop, exact: true }).first().click();
      await expect(page).toHaveURL(new RegExp(`${locale.path}/shop$`));
      await cardLink(page, locale.products, locale.product.title).click();
      await expect(panel(page, locale.product.title)).toBeVisible();

      await page.evaluate(() => history.go(-2));

      await expect(page).toHaveURL(new RegExp(`${contact}$`));
      await expect(page.getByRole("dialog")).toHaveCount(0);
    });

    // A link in the panel to another page does not crossfade the page: a modal
    // dialog leaving the top layer during a view transition crashed WebKit
    // (T1 notes). A link of the page still crossfades.
    test("a product the shop does not have is not found in the panel either, which leads home", async ({
      page,
    }) => {
      await countViewTransitions(page);
      const missing = `${locale.path}/products/no-such-product`;
      // A suggestion that leads to a product the shop does not have.
      await page.route("**/api/search?*", (route) =>
        route.fulfill({
          json: { suggestions: [{ kind: "product", label: "No such product", href: missing }] },
        }),
      );
      await page.goto(`${locale.path}/shop/tyres`);
      const supported = await page.evaluate(() => "startViewTransition" in document);
      await page.getByRole("banner").getByRole("link", { name: locale.shop, exact: true }).first().click();
      await expect(page).toHaveURL(new RegExp(`${locale.path}/shop$`));
      expect(await viewTransitions(page)).toBe(supported ? 1 : 0);
      const field = page.getByRole("main").getByRole("combobox", { name: locale.search });

      await field.pressSequentially(locale.query);
      await page.getByRole("listbox").getByRole("option", { name: "No such product" }).click();

      await expect(page).toHaveURL(new RegExp(`${missing}$`));
      await expect(panel(page, locale.notFound)).toBeVisible();
      // The page behind is still there.
      await expect(page.getByRole("heading", { level: 1 })).toHaveText([locale.shop]);

      // Its link to the home page closes it.
      await panel(page, locale.notFound).getByRole("link", { name: locale.home }).click();
      await expect(page).toHaveURL(new RegExp(`${locale.path}$`));
      await expect(page.getByRole("dialog")).toHaveCount(0);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      expect(await viewTransitions(page)).toBe(supported ? 1 : 0);
    });

    test("a card tapped on a device without hover locks before it opens, and unlocks on the way back", async ({
      page,
      isMobile,
    }) => {
      test.skip(!isMobile, "Only a device without hover plays the effect on a tap.");
      await page.goto(`${locale.path}/shop`);
      const link = cardLink(page, locale.products, locale.product.title);
      // The card's wrapper, which `ActivateOnTap` marks.
      const wrapper = page.locator("[data-active]");

      await link.scrollIntoViewIfNeeded();
      await link.tap();

      await expect(wrapper).toHaveCount(1);
      await expect(panel(page, locale.product.title)).toBeVisible();

      // The page was kept under the panel: back on it, the card is unlocked.
      await page.goBack();
      await expect(panel(page, locale.product.title)).toHaveCount(0);
      await expect(wrapper).toHaveCount(0);
    });
  });

  test.describe(`${locale.path} product page`, () => {
    test("a direct visit shows the full page, with no panel", async ({ page }) => {
      await page.goto(productAddress);

      await expect(page.getByRole("main").getByRole("heading", { level: 1 })).toHaveText([
        locale.product.title,
      ]);
      await expect(page.getByRole("dialog")).toHaveCount(0);
    });

    test("a reload of the panel shows the full page", async ({ page }) => {
      await page.goto(`${locale.path}/shop`);
      await cardLink(page, locale.products, locale.product.title).click();
      await expect(panel(page, locale.product.title)).toBeVisible();

      await page.reload();

      await expect(page.getByRole("dialog")).toHaveCount(0);
      await expect(page.getByRole("main").getByRole("heading", { level: 1 })).toHaveText([
        locale.product.title,
      ]);
    });

    test("a product the shop does not have is not found", async ({ page }) => {
      const response = await page.goto(`${locale.path}/products/no-such-product`);

      expect(response?.status()).toBe(404);
      await expect(page.getByRole("heading", { level: 1 })).toHaveText([locale.notFound]);
    });
  });
}
