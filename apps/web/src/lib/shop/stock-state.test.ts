import { describe, expect, test } from "vitest";
import { stockState } from "@/lib/shop/stock-state";

// Decision 11 of spec 007: the state of a variant from the fields the
// storefront already reads.
describe("stockState", () => {
  test("a variant for sale and in stock is ready to ship", () => {
    expect(stockState({ availableForSale: true, currentlyNotInStock: false })).toBe("in-stock");
  });

  test("a variant for sale but out of stock is sold on order", () => {
    expect(stockState({ availableForSale: true, currentlyNotInStock: true })).toBe("on-order");
  });

  test("a variant not for sale is unavailable", () => {
    expect(stockState({ availableForSale: false, currentlyNotInStock: false })).toBe("unavailable");
  });

  test("a variant not for sale is unavailable even when marked out of stock", () => {
    expect(stockState({ availableForSale: false, currentlyNotInStock: true })).toBe("unavailable");
  });
});
