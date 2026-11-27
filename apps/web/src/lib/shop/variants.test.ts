import { describe, expect, test } from "vitest";
import type { ProductVariant } from "@/lib/shop/product";
import { shownVariant } from "@/lib/shop/variants";

function variant(id: string, availableForSale: boolean): ProductVariant {
  return {
    id,
    title: id,
    selectedOptions: [],
    price: { amountCents: 100, currencyCode: "EUR" },
    availableForSale,
    currentlyNotInStock: false,
  };
}

// Until the buyer chooses (T8), the page shows the first variant for sale.
describe("shownVariant", () => {
  test("is the first variant for sale", () => {
    expect(shownVariant([variant("a", false), variant("b", true), variant("c", true)])?.id).toBe("b");
  });

  test("is the first variant when none is for sale", () => {
    expect(shownVariant([variant("a", false), variant("b", false)])?.id).toBe("a");
  });

  test("is nothing for a product without variants", () => {
    expect(shownVariant([])).toBeUndefined();
  });
});
