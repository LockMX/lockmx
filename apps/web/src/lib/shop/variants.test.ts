import { describe, expect, test } from "vitest";
import type { ProductVariant } from "@/lib/shop/product";
import { sharedSku, shownVariant } from "@/lib/shop/variants";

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

describe("sharedSku", () => {
  const sku = (value: string | undefined) => ({ ...variant(value ?? "x", true), sku: value });

  test("is the reference every variant shares", () => {
    expect(sharedSku([sku("LMX-1"), sku("LMX-1")])).toBe("LMX-1");
  });

  test("is none when they differ, or have none", () => {
    expect(sharedSku([sku("LMX-1"), sku("LMX-2")])).toBeUndefined();
    expect(sharedSku([sku(undefined)])).toBeUndefined();
    expect(sharedSku([sku("LMX-1"), sku(undefined)])).toBeUndefined();
  });
});
