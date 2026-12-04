import { readFileSync } from "node:fs";
import { expect, test, type Page } from "@playwright/test";

// The cart page and the header's count (spec 007, T9), on the example cart:
// the store is not connected in the end-to-end tests.
const locales = [
  {
    path: "/pt",
    cart: "Carrinho",
    empty: "O teu carrinho está vazio.",
    helmet: "Suporte de exemplo para capacetes",
    add: "Adicionar ao carrinho",
    increase: "Aumentar a quantidade",
    remove: "Remover",
    checkout: "Finalizar compra",
    exampleCheckout: "Compra de exemplo",
  },
  {
    path: "/en",
    cart: "Cart",
    empty: "Your cart is empty.",
    helmet: "Example helmet support",
    add: "Add to cart",
    increase: "Increase the quantity",
    remove: "Remove",
    checkout: "Check out",
    exampleCheckout: "Example checkout",
  },
];

for (const locale of locales) {
  const cartAddress = `${locale.path}/cart`;

  async function addHelmet(page: Page) {
    await page.goto(`${locale.path}/products/example-helmet-support`);
    await page.getByRole("button", { name: locale.add }).filter({ visible: true }).first().click();
    await expect(page.getByRole("banner").getByRole("link", { name: `${locale.cart} 1` })).toBeVisible();
  }

  function cartButton(page: Page) {
    return page.getByRole("banner").getByRole("link", { name: new RegExp(`^${locale.cart}`) });
  }

  test.describe(`${locale.path} cart`, () => {
    test("is empty without a cart, with a way to the shop", async ({ page }) => {
      await page.goto(cartAddress);

      await expect(page.getByText(locale.empty)).toBeVisible();
      await expect(cartButton(page)).toHaveAccessibleName(locale.cart);
    });

    test("shows the line added, and a change of quantity updates the totals from the server", async ({ page }) => {
      await addHelmet(page);
      await page.goto(cartAddress);

      await expect(page.getByText(locale.helmet, { exact: true }).first()).toBeVisible();
      await expect(page.locator("[data-cart-total]")).toContainText(/89[.,]00/);

      await page.getByRole("button", { name: locale.increase }).click();

      await expect(page.locator("[data-cart-total]")).toContainText(/178[.,]00/);
      await expect(cartButton(page)).toHaveAccessibleName(`${locale.cart} 2`);
    });

    test("removing the last line empties the cart and the count", async ({ page }) => {
      await addHelmet(page);
      await page.goto(cartAddress);

      await page.getByRole("button", { name: new RegExp(`^${locale.remove}`) }).click();

      await expect(page.getByText(locale.empty)).toBeVisible();
      await expect(cartButton(page)).toHaveAccessibleName(locale.cart);
    });

    test("the checkout of the example cart leads to a page that says it is an example", async ({ page }) => {
      await addHelmet(page);
      await page.goto(cartAddress);

      await page.getByRole("button", { name: locale.checkout }).click();

      await expect(page).toHaveURL(new RegExp(`${cartAddress}/example-checkout$`));
      await expect(page.getByRole("heading", { level: 1 })).toHaveText(locale.exampleCheckout);
    });

    // Read in the answer that sets it: Playwright's WebKit on Windows reports
    // every cookie as SameSite=None. `Secure` on every address but localhost
    // itself, where the test server runs over plain HTTP (cart-session.ts; the
    // unit tests check `Secure`). Without a cookie choice it lasts the browser
    // session (spec 008, decision 4).
    test("the cart cookie is HttpOnly and SameSite=Lax, for the session, out of reach of scripts", async ({ page }) => {
      await page.goto(`${locale.path}/products/example-helmet-support`);
      const answer = page.waitForResponse(
        async (response) =>
          response.request().method() === "POST" && ((await response.headerValue("set-cookie")) ?? "").includes("lockmx_cart="),
      );

      await page.getByRole("button", { name: locale.add }).filter({ visible: true }).first().click();

      const header = (await (await answer).headerValue("set-cookie"))!;
      const cookie = header.split(/\n|, (?=lockmx_cart=)/).find((each) => each.startsWith("lockmx_cart="))!;
      const attributes = cookie.split(";").map((each) => each.trim().toLowerCase());
      expect(attributes).toEqual(expect.arrayContaining(["httponly", "samesite=lax", "path=/"]));
      expect(attributes.some((each) => each.startsWith("max-age=") || each.startsWith("expires="))).toBe(false);
      expect(await page.evaluate(() => document.cookie)).not.toContain("lockmx_cart");
    });

    test("the count route answers only the number, never stored", async ({ request }) => {
      const response = await request.get("/api/cart/count");

      expect(await response.json()).toEqual({ count: 0 });
      expect(response.headers()["cache-control"]).toContain("no-store");
    });
  });
}

// The header asks for the count in the browser, and the layout never reads
// the cookie, so the public pages stay prerendered (spec 007, T9). Read from
// the build the test server runs.
test("the public pages stay static", () => {
  const manifest = JSON.parse(readFileSync(".next/prerender-manifest.json", "utf8")) as { routes: Record<string, unknown> };

  for (const path of ["/pt", "/en", "/pt/modular-system", "/en/contact", "/pt/privacy-policy"]) {
    expect(Object.keys(manifest.routes), path).toContain(path);
  }
  expect(Object.keys(manifest.routes)).not.toContain("/pt/cart");
});
