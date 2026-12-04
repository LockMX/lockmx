import { describe, expect, test } from "vitest";
import {
  buildSitemap,
  exampleCheckoutPath,
  localizedPath,
  productPath,
  publicPaths,
  shopSectionPath,
} from "@/lib/site/public-paths";

describe("localizedPath", () => {
  test.each([
    ["pt", "/", "/pt"],
    ["en", "/", "/en"],
    ["pt", "/company", "/pt/company"],
    ["en", "company/", "/en/company"],
  ] as const)("%s and %s give %s", (locale, path, expected) => {
    expect(localizedPath(locale, path)).toBe(expected);
  });
});

describe("shopSectionPath", () => {
  test("is the shop path followed by the section", () => {
    expect(shopSectionPath("tyres")).toBe("/shop/tyres");
  });
});

describe("productPath", () => {
  test("is the products path followed by the handle", () => {
    expect(productPath("example-rear-tyre")).toBe("/products/example-rear-tyre");
  });

  test("encodes a handle that is not plain text, so it stays one segment", () => {
    expect(productPath("pneu/traseiro?")).toBe("/products/pneu%2Ftraseiro%3F");
  });
});

describe("publicPaths", () => {
  test("has the home page, the modular system, contact and the policies, and no placeholder", () => {
    expect(publicPaths).toEqual([
      "/",
      "/modular-system",
      "/contact",
      "/privacy-policy",
      "/cookies",
      "/terms",
      "/returns",
    ]);
    expect(publicPaths.some((path) => path.includes("coming-soon"))).toBe(false);
  });
});

describe("buildSitemap", () => {
  const sitemap = buildSitemap(new URL("https://lockmx.com"), ["/", "/company"]);

  test("lists every path once per locale, with absolute addresses", () => {
    expect(sitemap.map((entry) => entry.url)).toEqual([
      "https://lockmx.com/pt",
      "https://lockmx.com/en",
      "https://lockmx.com/pt/company",
      "https://lockmx.com/en/company",
    ]);
  });

  test("gives each entry the address of the page in every language", () => {
    for (const entry of sitemap.filter((each) => each.url.endsWith("/company"))) {
      expect(entry.alternates?.languages).toEqual({
        "pt-PT": "https://lockmx.com/pt/company",
        en: "https://lockmx.com/en/company",
        "x-default": "https://lockmx.com/pt/company",
      });
    }
  });

  test("uses the public paths by default", () => {
    expect(buildSitemap(new URL("https://lockmx.com")).map((entry) => entry.url)).toEqual(
      publicPaths.flatMap((path) => [
        `https://lockmx.com${localizedPath("pt", path)}`,
        `https://lockmx.com${localizedPath("en", path)}`,
      ]),
    );
  });
});

// Spec 007, T7: where the checkout of the example cart leads.
describe("exampleCheckoutPath", () => {
  test("is under the cart, and not a public page", () => {
    expect(exampleCheckoutPath).toBe("/cart/example-checkout");
    expect(publicPaths).not.toContain(exampleCheckoutPath);
  });
});
