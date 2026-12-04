// The cookie banner itself (spec 008, T6). Unlike the other specs, these do not
// import `./fixtures`: each test starts with no cookie choice.
import { expect, test, type BrowserContext, type Page } from "@playwright/test";

const BANNER = "Cookies neste site";
const PRODUCT = "/pt/products/example-helmet-support";
const DAY = 24 * 60 * 60;

const banner = (page: Page) => page.getByRole("region", { name: BANNER });

async function cookie(context: BrowserContext, name: string) {
  return (await context.cookies()).find((each) => each.name === name);
}

async function addToCart(page: Page) {
  await page.goto(PRODUCT);
  await page.getByRole("button", { name: "Adicionar ao carrinho" }).filter({ visible: true }).first().click();
  await expect(page.getByRole("banner").getByRole("link", { name: "Carrinho 1" })).toBeVisible();
}

/** Seconds from now until the cookie expires; -1 for a session cookie. */
async function lifeOf(context: BrowserContext, name: string): Promise<number | undefined> {
  const found = await cookie(context, name);
  if (!found) return undefined;
  return found.expires === -1 ? -1 : found.expires - Date.now() / 1000;
}

test.describe("on the first visit", () => {
  test("the banner shows, and no cookie is set before a choice", async ({ page, context }) => {
    await page.goto("/pt");

    await expect(banner(page)).toBeVisible();
    await expect(banner(page).getByRole("link", { name: "Política de cookies" })).toHaveAttribute("href", "/pt/cookies");
    expect(await cookie(context, "lockmx_consent")).toBeUndefined();
    expect(await cookie(context, "lockmx_cart")).toBeUndefined();
  });
});

test.describe("Refuse all", () => {
  test("closes the banner, keeps the choice and gives a session cart", async ({ page, context }) => {
    await page.goto("/pt");
    await banner(page).getByRole("button", { name: "Recusar todos" }).click();

    await expect(banner(page)).toHaveCount(0);
    expect((await cookie(context, "lockmx_consent"))?.value).toMatch(/^1\.0\.\d{8}$/);

    await addToCart(page);
    expect(await lifeOf(context, "lockmx_cart")).toBe(-1);

    await page.goto("/pt/contact");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(banner(page)).toHaveCount(0);
  });
});

test.describe("Choose, then remember the cart", () => {
  test("keeps the cart for about 30 days", async ({ page, context }) => {
    await page.goto("/pt");
    await banner(page).getByRole("button", { name: "Escolher" }).click();
    await banner(page).getByRole("switch", { name: "Lembrar o carrinho" }).check();
    await banner(page).getByRole("button", { name: "Guardar escolha" }).click();
    await expect(banner(page)).toHaveCount(0);

    await addToCart(page);

    const life = await lifeOf(context, "lockmx_cart");
    expect(life).toBeGreaterThan(30 * DAY - 60);
    expect(life).toBeLessThanOrEqual(30 * DAY);
  });
});

test.describe("the footer button", () => {
  test("reopens the banner, and turning the cart off makes the cart cookie a session cookie", async ({
    page,
    context,
  }) => {
    await page.goto("/pt");
    await banner(page).getByRole("button", { name: "Aceitar todos" }).click();
    await addToCart(page);
    expect(await lifeOf(context, "lockmx_cart")).toBeGreaterThan(29 * DAY);

    // From another page: the product's "added" toast sits above every layer.
    await page.goto("/pt/contact");
    await page.getByRole("contentinfo").getByRole("button", { name: "Definições de cookies" }).click();
    const cart = banner(page).getByRole("switch", { name: "Lembrar o carrinho" });
    await expect(cart).toBeChecked();
    await cart.uncheck();
    await banner(page).getByRole("button", { name: "Guardar escolha" }).click();

    await expect(banner(page)).toHaveCount(0);
    await expect.poll(() => lifeOf(context, "lockmx_cart")).toBe(-1);
    expect((await cookie(context, "lockmx_consent"))?.value).toMatch(/^1\.0\.\d{8}$/);
  });
});

test.describe("with the keyboard alone", () => {
  test("the banner is reached early and used to choose", async ({ page, context, isMobile }) => {
    test.skip(isMobile, "The mobile project has no keyboard.");
    await page.goto("/pt");
    await expect(banner(page)).toBeVisible();

    const choose = banner(page).getByRole("button", { name: "Escolher" });
    let presses = 0;
    while (!(await choose.evaluate((element) => element === document.activeElement)) && presses < 10) {
      await page.keyboard.press("Tab");
      presses += 1;
    }
    await expect(choose).toBeFocused();

    await page.keyboard.press("Enter");
    const cart = banner(page).getByRole("switch", { name: "Lembrar o carrinho" });
    await expect(cart).toBeFocused();
    await page.keyboard.press("Space");
    await expect(cart).toBeChecked();
    await page.keyboard.press("Tab");
    await expect(banner(page).getByRole("button", { name: "Guardar escolha" })).toBeFocused();
    await page.keyboard.press("Enter");

    await expect(banner(page)).toHaveCount(0);
    expect((await cookie(context, "lockmx_consent"))?.value).toMatch(/^1\.1\.\d{8}$/);
  });
});
