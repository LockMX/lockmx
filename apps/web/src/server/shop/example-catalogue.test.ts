import { describe, expect, test } from "vitest";
import { locales } from "@/lib/i18n/config";
import type { ProductDetail } from "@/lib/shop/product";
import { stockState } from "@/lib/shop/stock-state";
import { exampleProduct, exampleProducts, exampleVariant } from "@/server/shop/example-catalogue";

// The example products have details for their pages (spec 007, T2).
function details(locale: (typeof locales)[number]): ProductDetail[] {
  return exampleProducts(locale).map((summary) => exampleProduct(locale, summary.handle)!);
}

describe("exampleProduct", () => {
  test("gives no product for a handle the examples do not have", () => {
    expect(exampleProduct("pt", "no-such-product")).toBeUndefined();
  });

  test.each(locales)("every example has details in %s, flagged as an example", (locale) => {
    for (const detail of details(locale)) {
      expect(detail.isExample).toBe(true);
      expect(detail.description.length).toBeGreaterThan(0);
      expect(detail.variants.length).toBeGreaterThan(0);
    }
  });

  test("the details are in the language of the page", () => {
    expect(exampleProduct("pt", "example-front-tyre")?.options[0]?.name).toBe("Medida");
    expect(exampleProduct("en", "example-front-tyre")?.options[0]?.name).toBe("Size");
  });

  // Hand-written flags must not drift from the variants they stand for.
  test.each(locales)("each card agrees with the variants of its product in %s", (locale) => {
    for (const detail of details(locale)) {
      const prices = detail.variants.map((variant) => variant.price.amountCents);
      expect(detail.price.amountCents, detail.handle).toBe(Math.min(...prices));
      expect(detail.priceVaries, detail.handle).toBe(new Set(prices).size > 1);
      expect(detail.availableForSale, detail.handle).toBe(
        detail.variants.some((variant) => variant.availableForSale),
      );
      if (!detail.priceVaries) {
        expect(detail.variants[0]?.compareAtPrice, detail.handle).toEqual(detail.compareAtPrice);
      }
    }
  });

  test("each variant's options are the product's options", () => {
    for (const detail of details("pt")) {
      for (const variant of detail.variants) {
        expect(variant.selectedOptions.map((option) => option.name)).toEqual(
          detail.options.map((option) => option.name),
        );
        for (const { name, value } of variant.selectedOptions) {
          expect(detail.options.find((option) => option.name === name)?.values).toContain(value);
        }
      }
    }
  });

  // A cart line names a variant by its id, so an id leads to one variant.
  test("variant ids are unique across the examples", () => {
    const ids = details("pt").flatMap((detail) => detail.variants.map((variant) => variant.id));
    expect(new Set(ids).size).toBe(ids.length);
  });

  test("the examples cover the three stock states", () => {
    const states = new Set(details("pt").flatMap((detail) => detail.variants.map(stockState)));
    expect(states).toEqual(new Set(["in-stock", "on-order", "unavailable"]));
  });

  test("one example is made to measure, for three vehicles under one option", () => {
    const madeToMeasure = details("pt").filter((detail) => detail.madeToMeasure);

    expect(madeToMeasure).toHaveLength(1);
    expect(madeToMeasure[0]?.options).toHaveLength(1);
    expect(madeToMeasure[0]?.options[0]?.values).toHaveLength(3);
    expect(madeToMeasure[0]?.variants).toHaveLength(3);
  });

  test("some examples have highlights and specifications, others have none", () => {
    const all = details("en");

    expect(all.some((detail) => detail.highlights.length > 0)).toBe(true);
    expect(all.some((detail) => detail.specifications.length > 0)).toBe(true);
    expect(all.some((detail) => detail.highlights.length === 0 && detail.specifications.length === 0)).toBe(
      true,
    );
  });

  test("one example has a description with paragraphs, bold text and a list", () => {
    const description = exampleProduct("pt", "example-helmet-support")?.description ?? [];

    expect(description.filter((block) => block.kind === "paragraph").length).toBeGreaterThan(1);
    expect(description.some((block) => block.kind === "list")).toBe(true);
    expect(
      description.some((block) => block.kind === "paragraph" && block.content.some((run) => run.kind === "text" && run.bold)),
    ).toBe(true);
  });

  // One example has neutral example photos, so the photo viewer can be seen
  // (spec 007, T5); the others keep the placeholder.
  test("only the helmet support has photos, all neutral example files, and its card shows the first", () => {
    const withPhotos = details("pt").filter((detail) => detail.images.length > 0);

    expect(withPhotos.map((detail) => detail.handle)).toEqual(["example-helmet-support"]);
    const [helmet] = withPhotos;
    expect(helmet.images.length).toBeGreaterThan(1);
    expect(helmet.images.every((image) => /^\/examples\/photo-\d+\.svg$/.test(image.url))).toBe(true);
    expect(helmet.image).toEqual(helmet.images[0]);
  });

  test("an example photo has no alternative text of its own: the page names it", () => {
    expect(details("pt").flatMap((detail) => detail.images).every((image) => image.altText === undefined)).toBe(true);
  });
});

// The example cart reads its prices here (spec 007, T7).
describe("exampleVariant", () => {
  test("finds every variant of every example, with its product", () => {
    for (const detail of details("en")) {
      for (const variant of detail.variants) {
        expect(exampleVariant("en", variant.id)).toEqual({ product: detail, variant });
      }
    }
  });

  test("an id no example has is not found", () => {
    expect(exampleVariant("pt", "example-99-variant-1")).toBeUndefined();
  });
});
