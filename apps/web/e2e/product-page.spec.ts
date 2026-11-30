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
    viewer: {
      name: "Fotografias de Suporte de exemplo para capacetes",
      enlarge: "Ver em grande: Suporte de exemplo para capacetes, fotografia {index} de 4",
      counter: "{index} de 4",
      next: "Fotografia seguinte",
      thumbnails: "Miniaturas",
      close: "Fechar",
    },
    buy: {
      cart: "Carrinho",
      add: "Adicionar ao carrinho",
      increase: "Aumentar a quantidade",
      quantity: "Quantidade",
      added: "Adicionado ao carrinho",
      viewCart: "Ver carrinho",
      chooseSize: "Escolhe: Medida",
      onOrderSize: "80/100-21",
      notForSale: "Esta opção não está à venda.",
      vehicle: "Qual a tua viatura?",
      otherVehicle: "Outra viatura",
      prepare: "Preparar email",
      make: "Marca",
      missing: "Falta preencher: Marca, Modelo",
      noWithdrawal: "não tem direito de livre resolução",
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
    viewer: {
      name: "Photos of Example helmet support",
      enlarge: "View larger: Example helmet support, photo {index} of 4",
      counter: "{index} of 4",
      next: "Next photo",
      thumbnails: "Thumbnails",
      close: "Close",
    },
    buy: {
      cart: "Cart",
      add: "Add to cart",
      increase: "Increase the quantity",
      quantity: "Quantity",
      added: "Added to cart",
      viewCart: "View cart",
      chooseSize: "Choose: Size",
      onOrderSize: "80/100-21",
      notForSale: "This option is not for sale.",
      vehicle: "What is your vehicle?",
      otherVehicle: "Another vehicle",
      prepare: "Prepare the email",
      make: "Make",
      missing: "Still to fill in: Make, Model",
      noWithdrawal: "has no right of withdrawal",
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
      await expect(main.getByText(/89[.,]00/).first()).toBeVisible();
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

    // The mosaic is made as tall as one with many photos.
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

  // The photo viewer (spec 007, T5), on the example with photos.
  test.describe(`${locale.path} photo viewer`, () => {
    const helmet = locale.featuredProduct;
    const helmetAddress = `${locale.path}/products/${helmet.handle}`;
    const at = (template: string, index: number) => template.replace("{index}", String(index));

    function photo(page: Page | Locator, index: number): Locator {
      return page.getByRole("button", { name: at(locale.viewer.enlarge, index), exact: true });
    }

    function viewer(page: Page): Locator {
      return page.getByRole("dialog", { name: locale.viewer.name });
    }

    function thumbnails(page: Page): Locator {
      return viewer(page).getByRole("group", { name: locale.viewer.thumbnails }).getByRole("button");
    }

    test("opens at the photo clicked, moves between the photos, and closes back onto the photo shown", async ({
      page,
    }) => {
      await page.goto(helmetAddress);

      await photo(page, 2).click();

      const dialog = viewer(page);
      await expect(dialog).toBeVisible();
      await expect(dialog.getByText(at(locale.viewer.counter, 2), { exact: true })).toBeVisible();
      await dialog.getByRole("button", { name: locale.viewer.next }).click();
      await expect(dialog.getByText(at(locale.viewer.counter, 3), { exact: true })).toBeVisible();
      await page.keyboard.press("ArrowRight");
      await page.keyboard.press("ArrowRight");
      await expect(dialog.getByText(at(locale.viewer.counter, 1), { exact: true })).toBeVisible();
      await thumbnails(page).nth(3).click();
      await expect(dialog.getByText(at(locale.viewer.counter, 4), { exact: true })).toBeVisible();
      await expect(thumbnails(page).nth(3)).toHaveAttribute("aria-current", "true");
      await expect(thumbnails(page).nth(0)).not.toHaveAttribute("aria-current");

      await page.keyboard.press("Escape");

      await expect(dialog).toHaveCount(0);
      await expect(photo(page, 4)).toBeFocused();
    });

    test("in the product panel, opened by keyboard, Escape closes only the viewer", async ({ page }) => {
      await page.goto(`${locale.path}/shop`);
      await cardLink(page, locale.products, helmet.title).click();
      const productPanel = panel(page, helmet.title);
      await expect(productPanel).toBeVisible();

      await photo(productPanel, 1).focus();
      await page.keyboard.press("Enter");
      await expect(viewer(page)).toBeVisible();
      await page.keyboard.press("Escape");

      await expect(viewer(page)).toHaveCount(0);
      await expect(productPanel).toBeVisible();
      await expect(page).toHaveURL(new RegExp(`${helmetAddress}$`));
      await expect(photo(productPanel, 1)).toBeFocused();

      // A second Escape closes the panel.
      await page.keyboard.press("Escape");
      await expect(productPanel).toHaveCount(0);
    });

    test("in the product panel, the close button closes only the viewer", async ({ page }) => {
      await page.goto(`${locale.path}/shop`);
      await cardLink(page, locale.products, helmet.title).click();
      const productPanel = panel(page, helmet.title);
      await photo(productPanel, 2).click();

      await viewer(page).getByRole("button", { name: locale.viewer.close }).click();

      await expect(viewer(page)).toHaveCount(0);
      await expect(productPanel).toBeVisible();
    });

    test("at 320 px the thumbnails are a row under the photo, with no sideways scroll of the page", async ({ page }) => {
      await page.setViewportSize({ width: 320, height: 640 });
      await page.goto(helmetAddress);
      await photo(page, 1).click();
      await expect(viewer(page)).toBeVisible();

      const boxes = await Promise.all((await thumbnails(page).all()).map((each) => each.boundingBox()));
      const large = (await viewer(page).locator("[data-viewer-photo]").boundingBox())!;
      for (const box of boxes) {
        expect(Math.round(box!.y)).toBe(Math.round(boxes[0]!.y));
        expect(box!.y).toBeGreaterThanOrEqual(large.y + large.height);
      }
      const dialog = (await viewer(page).boundingBox())!;
      expect([dialog.x, dialog.y, dialog.width, dialog.height].map(Math.round)).toEqual([0, 0, 320, 640]);
    });

    test("on a wide screen the thumbnails are a column on the left", async ({ page, isMobile }) => {
      test.skip(isMobile, "A phone shows the row.");
      await page.setViewportSize({ width: 1440, height: 900 });
      await page.goto(helmetAddress);
      await photo(page, 1).click();
      await expect(viewer(page)).toBeVisible();

      const boxes = await Promise.all((await thumbnails(page).all()).map((each) => each.boundingBox()));
      const large = (await viewer(page).locator("[data-viewer-photo]").boundingBox())!;
      for (const box of boxes) {
        expect(Math.round(box!.x)).toBe(Math.round(boxes[0]!.x));
        expect(box!.x + box!.width).toBeLessThanOrEqual(large.x);
      }
    });

    // As the panel (T4): no morph in the Safari engine.
    test("the photo grows into the viewer and back, outside the Safari engine", async ({ page, browserName }) => {
      await countViewTransitions(page);
      await page.goto(helmetAddress);
      const supported = await page.evaluate(() => "startViewTransition" in document);
      const morphs = async () =>
        (await animated(page)).filter((each) => /^::view-transition-group\(product-viewer-/.test(each.pseudo)).length;

      await photo(page, 1).click();
      await expect(viewer(page)).toBeVisible();
      if (browserName !== "webkit" && supported) await expect.poll(morphs).toBe(1);

      await page.keyboard.press("Escape");
      await expect(viewer(page)).toHaveCount(0);
      if (browserName !== "webkit" && supported) await expect.poll(morphs).toBe(2);
      if (browserName === "webkit") expect(await morphs()).toBe(0);
    });

    test("magnifies a photo under the pointer, only on a device that hovers", async ({ page }) => {
      await page.goto(helmetAddress);
      const hovers = await page.evaluate(() => matchMedia("(hover: hover) and (pointer: fine)").matches);
      const magnified = photo(page, 1).locator("[data-magnified]");

      await photo(page, 1).hover();

      await expect
        .poll(() => magnified.evaluate((element) => getComputedStyle(element).scale))
        .toBe(hovers ? "2" : "none");
    });
  });

  // The buying controls (spec 007, T8), on the example cart.
  test.describe(`${locale.path} buying controls`, () => {
    const helmet = locale.featuredProduct;
    const helmetAddress = `${locale.path}/products/${helmet.handle}`;
    const tyreAddress = `${locale.path}/products/example-front-tyre`;

    function cartButton(page: Page): Locator {
      return page.getByRole("banner").getByRole("link", { name: new RegExp(`^${locale.buy.cart}`) });
    }

    function addButton(page: Page | Locator): Locator {
      return page.getByRole("button", { name: locale.buy.add }).filter({ visible: true }).first();
    }

    test("adds to the cart, says so with a way to the cart, and the header counts it without a reload", async ({
      page,
    }) => {
      await page.goto(helmetAddress);
      await markPage(page);
      await expect(cartButton(page)).toHaveAccessibleName(locale.buy.cart);

      await page.getByRole("button", { name: locale.buy.increase }).click();
      await addButton(page).click();

      const toast = page.getByRole("status").filter({ hasText: locale.buy.added });
      await expect(toast).toBeVisible();
      await expect(toast.getByRole("link", { name: locale.buy.viewCart })).toHaveAttribute("href", `${locale.path}/cart`);
      await expect(cartButton(page)).toHaveAccessibleName(`${locale.buy.cart} 2`);
      expect(await pageWasKept(page)).toBe(true);

      // The count is read again on a new page.
      await page.goto(`${locale.path}/shop`);
      await expect(cartButton(page)).toHaveAccessibleName(`${locale.buy.cart} 2`);
    });

    test("in the product panel, adds without leaving it", async ({ page }) => {
      await page.goto(`${locale.path}/shop`);
      await cardLink(page, locale.products, helmet.title).click();
      const productPanel = panel(page, helmet.title);

      await addButton(productPanel).click();

      await expect(productPanel.getByRole("status").filter({ hasText: locale.buy.added })).toBeVisible();
      await expect(productPanel).toBeVisible();
      await page.keyboard.press("Escape");
      await expect(cartButton(page)).toHaveAccessibleName(`${locale.buy.cart} 1`);
    });

    test("asks for a size first, and the price and the stock follow the size chosen", async ({ page }) => {
      await page.goto(tyreAddress);

      await expect(addButton(page)).toBeDisabled();
      await expect(page.getByText(locale.buy.chooseSize).first()).toBeVisible();
      await page.getByRole("radio", { name: locale.buy.onOrderSize }).check();
      await expect(addButton(page)).toBeEnabled();
      await expect(page.locator("[data-stock]").first()).toHaveAttribute("data-stock", "on-order");
      await expect(page.locator("[data-product-buy]").first()).toContainText(/79[.,]90/);
    });

    test("a size not for sale cannot be added, and the button says why", async ({ page }) => {
      await page.goto(`${locale.path}/products/example-t-shirt`);

      await page.getByRole("radio", { name: "XL", exact: true }).check();

      await expect(addButton(page)).toBeDisabled();
      await expect(page.getByText(locale.buy.notForSale).first()).toBeVisible();
    });

    test("the choice, the quantity and the button are reached and used by keyboard", async ({ page, isMobile }) => {
      test.skip(isMobile, "A phone has no keyboard.");
      await page.goto(tyreAddress);
      const first = page.getByRole("radio").first();

      await first.focus();
      await page.keyboard.press("Space");
      await expect(first).toBeChecked();
      await page.getByRole("spinbutton", { name: locale.buy.quantity }).focus();
      await page.keyboard.press("ArrowUp");
      await expect(page.getByRole("spinbutton", { name: locale.buy.quantity })).toHaveValue("2");
      await addButton(page).focus();
      await page.keyboard.press("Enter");

      await expect(page.getByRole("status").filter({ hasText: locale.buy.added })).toBeVisible();
    });

    test("on a phone a bar at the bottom holds the price and the button", async ({ page }) => {
      await page.setViewportSize({ width: 320, height: 640 });
      await page.goto(helmetAddress);

      const bar = page.locator("[data-buy-bar]");
      await expect(bar).toBeInViewport();
      const box = (await bar.boundingBox())!;
      expect(Math.round(box.y + box.height)).toBe(640);
      await expect(bar.getByRole("button", { name: locale.buy.add })).toBeVisible();
    });

    test("on a wide screen there is no bar at the bottom", async ({ page, isMobile }) => {
      test.skip(isMobile, "A phone shows the bar.");
      await page.setViewportSize({ width: 1440, height: 900 });
      await page.goto(helmetAddress);

      await expect(page.locator("[data-buy-bar]")).toBeHidden();
    });
  });

  // "Outra viatura" (spec 007, T10), on the example made to measure.
  test.describe(`${locale.path} quote for a vehicle not made yet`, () => {
    // Open point 5: said before buying, on a product made to measure only.
    test("a product made to measure says it has no right of withdrawal, another product does not", async ({ page }) => {
      await page.goto(`${locale.path}/products/example-boot-support`);
      await expect(page.getByText(locale.buy.noWithdrawal)).toBeVisible();

      await page.goto(`${locale.path}/products/${locale.featuredProduct.handle}`);
      await expect(page.getByText(locale.buy.noWithdrawal)).toHaveCount(0);
    });

    test("asks for the vehicle, and 'Outra viatura' shows the quote form, which says what is missing", async ({
      page,
    }) => {
      await page.goto(`${locale.path}/products/example-boot-support`);
      const vehicles = page.getByRole("group", { name: locale.buy.vehicle });

      await expect(vehicles.getByRole("radio").last()).toHaveAccessibleName(locale.buy.otherVehicle);
      await vehicles.getByRole("radio", { name: locale.buy.otherVehicle }).check();

      const prepare = page.getByRole("button", { name: locale.buy.prepare });
      await expect(prepare).toBeVisible();
      await expect(page.getByRole("button", { name: locale.buy.add })).toHaveCount(0);
      await prepare.click();
      await expect(page.getByRole("alert").filter({ hasText: locale.buy.missing })).toBeVisible();
      await expect(page.getByRole("textbox", { name: new RegExp(locale.buy.make) })).toBeVisible();
    });
  });
}
