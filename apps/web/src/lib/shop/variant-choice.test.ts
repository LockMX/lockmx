import { describe, expect, test } from "vitest";
import type { ProductVariant } from "@/lib/shop/product";
import { choiceOptions, selectionOf, variantFor } from "@/lib/shop/variant-choice";

function variant(id: string, options: Record<string, string>): ProductVariant {
  return {
    id,
    title: Object.values(options).join(" / "),
    selectedOptions: Object.entries(options).map(([name, value]) => ({ name, value })),
    price: { amountCents: 100, currencyCode: "EUR" },
    availableForSale: true,
    currentlyNotInStock: false,
  };
}

const variants = [
  variant("a", { Medida: "110/90-19", Cor: "Preto" }),
  variant("b", { Medida: "120/80-19", Cor: "Preto" }),
  variant("c", { Medida: "120/80-19", Cor: "Branco" }),
];

describe("choiceOptions", () => {
  test("a product with no choice has none to choose from", () => {
    expect(choiceOptions([{ name: "Title", values: ["Default Title"] }])).toEqual([]);
  });

  test("keeps the options a buyer chooses", () => {
    const options = [{ name: "Medida", values: ["110/90-19", "120/80-19"] }];
    expect(choiceOptions(options)).toEqual(options);
  });
});

describe("variantFor", () => {
  test("is the variant with every chosen value", () => {
    expect(variantFor(variants, { Medida: "120/80-19", Cor: "Branco" })?.id).toBe("c");
  });

  test("is none when no variant has that combination", () => {
    expect(variantFor(variants, { Medida: "110/90-19", Cor: "Branco" })).toBeUndefined();
  });

  test("reads a variant's options back as a selection", () => {
    expect(selectionOf(variants[1]!)).toEqual({ Medida: "120/80-19", Cor: "Preto" });
  });
});
