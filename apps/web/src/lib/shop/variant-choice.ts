import type { ProductOption, ProductVariant } from "@/lib/shop/product";

// The choice of a variant in the buying column (spec 007, T8).

/** The value of each option the buyer has chosen, by the option's name. */
export type Selection = Readonly<Record<string, string>>;

// Shopify's single option of a product with no choice.
const NO_CHOICE = { name: "Title", value: "Default Title" };

/** The options the buyer chooses from: none for a product with no choice. */
export function choiceOptions(options: readonly ProductOption[]): ProductOption[] {
  return options.filter(
    (option) => !(option.name === NO_CHOICE.name && option.values.length === 1 && option.values[0] === NO_CHOICE.value),
  );
}

/** The options of a variant as a selection. */
export function selectionOf(variant: ProductVariant): Selection {
  return Object.fromEntries(variant.selectedOptions.map(({ name, value }) => [name, value]));
}

/** The variant with every chosen value, or undefined when there is none. */
export function variantFor(variants: readonly ProductVariant[], selection: Selection): ProductVariant | undefined {
  return variants.find((variant) =>
    variant.selectedOptions.every(({ name, value }) => selection[name] === undefined || selection[name] === value),
  );
}
