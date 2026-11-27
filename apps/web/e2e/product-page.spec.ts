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
    view: {
      type: "Sistema modular",
      example: "Exemplo",
      stock: "Pronto a enviar",
      highlights: "Características principais",
      highlight: "Encaixa no sistema modular",
      description: "Descrição",
      specifications: "Especificações",
      specification: ["Peso", "1,2 kg"],
      metaDescription: "Suporte de exemplo para guardar dois capacetes na carrinha.",
    },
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
    view: {
      type: "Modular system",
      example: "Example",
      stock: "Ready to ship",
      highlights: "Key features",
      highlight: "Fits the modular system",
      description: "Description",
      specifications: "Specifications",
      specification: ["Weight", "1,2 kg"],
      metaDescription: "Example support to keep two helmets in the van.",
    },
  },
];

function panel(page: Page, title: string): Locator {
  return page.getByRole("dialog", { name: title });
}

// Waits for the panel to finish its entrance, so it is measured where it rests.
async function settled(dialog: Locator) {
  await dialog.evaluate((element) => Promise.all(element.getAnimations().map((animation) => animation.finished)));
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

type Animated = { pseudo: string; duration: number };

// Counts the view transitions the page starts, and records what each one
// animates: its pseudo-elements and how long they last.
async function countViewTransitions(page: Page) {
  await page.addInitScript(() => {
    const counted = window as unknown as { viewTransitions: number; animated: Animated[][] };
    counted.viewTransitions = 0;
    counted.animated = [];
    const start = Document.prototype.startViewTransition;
    if (!start) return;
    Document.prototype.startViewTransition = function (this: Document, ...args) {
      counted.viewTransitions += 1;
      const transition = start.apply(this, args);
      const index = counted.animated.push([]) - 1;
      transition.ready
        .then(() => {
          counted.animated[index] = document.getAnimations().flatMap((animation) => {
            const effect = animation.effect as KeyframeEffect | null;
            if (!effect?.pseudoElement) return [];
            return [{ pseudo: effect.pseudoElement, duration: Number(effect.getComputedTiming().duration) }];
          });
        })
        .catch((error: Error) => {
          counted.animated[index] = [{ pseudo: `skipped: ${error.name} ${error.message}`, duration: 0 }];
        });
      return transition;
    } as typeof start;
  });
}

function viewTransitions(page: Page): Promise<number> {
  return page.evaluate(() => (window as unknown as { viewTransitions: number }).viewTransitions);
}

function animated(page: Page): Promise<Animated[]> {
  return page.evaluate(() => (window as unknown as { animated: Animated[][] }).animated.flat());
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
      await expect(page.getByRole("main").getByRole("heading", { level: 1 })).toHaveText([locale.shop]);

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
      await expect(page.getByRole("main").getByRole("heading", { level: 1 })).toHaveText([locale.shop]);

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

  // The panel (spec 007, T4).
  test.describe(`${locale.path} product panel, its look and its ways out`, () => {
    const shopUrl = new RegExp(`${locale.path}/shop$`);
    const morph = `::view-transition-group(product-photo-${locale.product.handle})`;

    // Decided by the owner (T4 notes): the Safari engine crashed after the morph.
    test("the card's photo grows into the panel, and in the Safari engine the panel rises in", async ({
      page,
      browserName,
    }) => {
      await countViewTransitions(page);
      await page.goto(`${locale.path}/shop`);
      const supported = await page.evaluate(() => "startViewTransition" in document);

      await cardLink(page, locale.products, locale.product.title).click();

      const dialog = panel(page, locale.product.title);
      await expect(dialog).toBeVisible();
      if (browserName === "webkit") {
        await expect(dialog).toHaveAttribute("data-rise", "");
        expect((await animated(page)).map((each) => each.pseudo)).not.toContain(morph);
      } else if (supported) {
        await expect.poll(async () => (await animated(page)).map((each) => each.pseudo)).toContain(morph);
      }
      if (browserName !== "webkit") await expect(dialog).not.toHaveAttribute("data-rise");
    });

    // The helmet support is in the shop and among the featured products of the
    // home page: its card must not fly from one to the other.
    test("a change of page does not fly a card to the same product on the next page", async ({ page }) => {
      await countViewTransitions(page);
      await page.goto(`${locale.path}/shop`);
      await expect(cardLink(page, locale.products, locale.featuredProduct.title)).toBeVisible();

      await page.getByRole("banner").locator(`a[href="${locale.path}"]`).first().click();

      await expect(cardLink(page, locale.featured, locale.featuredProduct.title)).toBeVisible();
      const pseudos = (await animated(page)).map((each) => each.pseudo);
      expect(pseudos.filter((pseudo) => pseudo.includes("product-photo-"))).toEqual([]);
    });

    test("the focus moves into the panel, stays out of the page behind, and goes back to the card", async ({
      page,
    }) => {
      await page.goto(`${locale.path}/shop`);
      const link = cardLink(page, locale.products, locale.product.title);
      await link.focus();

      await page.keyboard.press("Enter");

      const dialog = panel(page, locale.product.title);
      await expect(dialog).toBeVisible();
      await expect.poll(() => dialog.evaluate((element) => element.contains(document.activeElement))).toBe(true);
      // The page behind is inert: the keyboard never reaches it.
      for (let step = 0; step < 6; step += 1) {
        await page.keyboard.press("Tab");
        const behind = await page.evaluate(() =>
          Boolean(document.activeElement?.closest("main, header, footer")),
        );
        expect(behind).toBe(false);
      }

      await page.keyboard.press("Escape");

      await expect(dialog).toHaveCount(0);
      await expect(page).toHaveURL(shopUrl);
      await expect(link).toBeFocused();
    });

    test("a click on the darkened page above the panel closes it", async ({ page, isMobile }) => {
      test.skip(isMobile, "On a phone the panel fills the screen.");
      await page.setViewportSize({ width: 1440, height: 900 });
      await page.goto(`${locale.path}/shop`);
      await cardLink(page, locale.products, locale.product.title).click();
      await expect(panel(page, locale.product.title)).toBeVisible();

      await page.mouse.click(720, 10);

      await expect(panel(page, locale.product.title)).toHaveCount(0);
      await expect(page).toHaveURL(shopUrl);
    });

    test("on a wide screen the panel takes the full width and most of the height, the close button above it", async ({
      page,
      isMobile,
    }) => {
      test.skip(isMobile, "On a phone the panel fills the screen.");
      await page.setViewportSize({ width: 1440, height: 900 });
      await page.goto(`${locale.path}/shop`);
      await cardLink(page, locale.products, locale.product.title).click();
      const dialog = panel(page, locale.product.title);
      await expect(dialog).toBeVisible();
      await settled(dialog);

      const box = (await dialog.boundingBox())!;
      expect(box.width).toBeCloseTo(1440, -1);
      expect(Math.abs(box.height - 900 * 0.88)).toBeLessThanOrEqual(2);
      expect(Math.abs(box.y - (900 - box.height) / 2)).toBeLessThanOrEqual(2);
      const close = (await dialog.getByRole("button", { name: locale.close }).boundingBox())!;
      const body = (await dialog.locator("[data-panel-body]").boundingBox())!;
      expect(close.y + close.height).toBeLessThanOrEqual(body.y);
    });

    test("on a phone the panel fills the screen, the close button over it", async ({ page }) => {
      await page.setViewportSize({ width: 320, height: 640 });
      await page.goto(`${locale.path}/shop`);
      await cardLink(page, locale.products, locale.product.title).click();
      const dialog = panel(page, locale.product.title);
      await expect(dialog).toBeVisible();
      await settled(dialog);

      const box = (await dialog.boundingBox())!;
      expect([box.x, box.y, box.width, box.height].map(Math.round)).toEqual([0, 0, 320, 640]);
      await expect(dialog.getByRole("button", { name: locale.close })).toBeInViewport();
      const overflow = await dialog
        .locator("[data-panel-body]")
        .evaluate((body) => body.scrollWidth - body.clientWidth);
      expect(overflow).toBeLessThanOrEqual(0);
    });

    test("under reduced motion nothing moves", async ({ page }) => {
      await page.emulateMedia({ reducedMotion: "reduce" });
      await countViewTransitions(page);
      await page.goto(`${locale.path}/shop`);

      await cardLink(page, locale.products, locale.product.title).click();

      const dialog = panel(page, locale.product.title);
      await expect(dialog).toBeVisible();
      for (const { duration } of await animated(page)) expect(duration).toBeLessThanOrEqual(1);
      const own = await dialog.evaluate((element) =>
        element.getAnimations().map((animation) => Number(animation.effect?.getComputedTiming().duration)),
      );
      for (const duration of own) expect(duration).toBeLessThanOrEqual(1);
    });
  });

  // The product view (spec 007, T3), on the example with every block.
  test.describe(`${locale.path} product view`, () => {
    const helmet = locale.featuredProduct;
    const helmetAddress = `${locale.path}/products/${helmet.handle}`;

    test("shows the buying column and the details of the product", async ({ page }) => {
      await page.goto(helmetAddress);
      const main = page.getByRole("main");

      await expect(main.getByRole("heading", { level: 1 })).toHaveText([helmet.title]);
      await expect(main.getByText(locale.view.type, { exact: true })).toBeVisible();
      await expect(main.getByText(locale.view.example, { exact: true })).toBeVisible();
      await expect(main.getByText(/89[.,]00/)).toBeVisible();
      await expect(main.getByText(locale.view.stock)).toBeVisible();
      await expect(main.getByRole("heading", { level: 2, name: locale.view.highlights })).toBeVisible();
      await expect(main.getByText(locale.view.highlight)).toBeVisible();
      await expect(main.getByRole("heading", { level: 2, name: locale.view.description })).toBeVisible();
      const specifications = main.getByRole("table", { name: locale.view.specifications });
      await expect(specifications.getByRole("row").first()).toHaveText(locale.view.specification.join(""));
    });

    test("names the page after the product, at its own address", async ({ page }) => {
      await page.goto(helmetAddress);

      await expect(page).toHaveTitle(`${helmet.title} | LockMX`);
      await expect(page.locator('meta[name="description"]')).toHaveAttribute(
        "content",
        new RegExp(`^${locale.view.metaDescription}`),
      );
      await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", new RegExp(`${helmetAddress}$`));
    });

    // The metadata of a page in a slot is not applied on a navigation in the
    // site (T3 notes): the panel, a dialog named after the product, keeps the
    // title of the page under it.
    test("the panel keeps the title of the page under it, and back keeps it too", async ({ page }) => {
      await page.goto(`${locale.path}/shop`);
      await expect(page).toHaveTitle(`${locale.shop} | LockMX`);

      await cardLink(page, locale.products, locale.product.title).click();
      await expect(panel(page, locale.product.title)).toBeVisible();
      await expect(page).toHaveTitle(`${locale.shop} | LockMX`);

      await page.goBack();
      await expect(panel(page, locale.product.title)).toHaveCount(0);
      await expect(page).toHaveTitle(`${locale.shop} | LockMX`);
    });

    test("the headings go from the title down, without a gap", async ({ page }) => {
      await page.goto(helmetAddress);

      const levels = await page
        .getByRole("main")
        .evaluate((main) => [...main.querySelectorAll("h1, h2, h3, h4, h5, h6")].map((each) => Number(each.tagName[1])));
      expect(levels[0]).toBe(1);
      levels.slice(1).forEach((level, index) => expect(level - levels[index]!).toBeLessThanOrEqual(1));
    });

    // The example has no photos: the mosaic is made as tall as a real one.
    test("the buying column stays below the header while the photos scroll, then moves up", async ({
      page,
      isMobile,
    }) => {
      test.skip(isMobile, "One column on a phone.");
      await page.setViewportSize({ width: 1440, height: 900 });
      await page.goto(helmetAddress);
      await page.locator("[data-photos]").evaluate((photos) => {
        (photos as HTMLElement).style.minHeight = "2400px";
      });
      const column = page.locator("[data-product-buying]");
      const header = await page.getByRole("banner").evaluate((banner) => banner.getBoundingClientRect().height);
      const before = (await column.boundingBox())!.y;

      await page.evaluate(() => window.scrollTo(0, 800));
      // Its top is the header's height, under the header's border.
      await expect.poll(async () => Math.abs((await column.boundingBox())!.y - header)).toBeLessThanOrEqual(1);
      expect(before).toBeGreaterThan(header);

      await page.evaluate(() => window.scrollTo(0, 3800));
      await expect.poll(async () => (await column.boundingBox())!.y).toBeLessThan(header);
    });

    for (const width of [320, 768]) {
      test(`is one column at ${width} px, the photos first, with no sideways scroll`, async ({ page }) => {
        await page.setViewportSize({ width, height: 800 });
        await page.goto(helmetAddress);

        const photos = (await page.locator("[data-photos]").boundingBox())!;
        const column = (await page.locator("[data-product-buying]").boundingBox())!;
        expect(column.y).toBeGreaterThanOrEqual(photos.y + photos.height);
        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
        );
        expect(overflow).toBeLessThanOrEqual(0);
      });
    }
  });
}
