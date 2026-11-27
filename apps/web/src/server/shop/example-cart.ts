import "server-only";
import type { Locale } from "@/lib/i18n/config";
import { MAX_LINE_QUANTITY, type Cart, type CartFailure, type CartLine } from "@/lib/shop/cart";
import { parseExampleVariantId, parseQuantity } from "@/lib/shop/cart-input";
import type { Money } from "@/lib/shop/product";
import { exampleVariant } from "@/server/shop/example-catalogue";

// The cart while the store is not connected (spec 007, "Example data"): its
// lines are kept in the cart cookie, as variant ids and quantities only. Every
// price is read from the example catalogue on the server, and the cart and
// each line are marked as examples.

export type ExampleLine = { variantId: string; quantity: number };

// Shopify's single option of a product with no choice.
const NO_CHOICE = "Default Title";

// More lines than the example catalogue has variants is not a cart it made.
const MAX_LINES = 50;

type Change = { ok: true; lines: ExampleLine[] } | { ok: false; failure: CartFailure };

/** Adds to the line of that variant, or a new line; never past 10 of one variant. */
export function addExampleLine(lines: readonly ExampleLine[], variantId: string, quantity: number): Change {
  const found = exampleVariant("pt", variantId);
  if (!found || !found.variant.availableForSale) return { ok: false, failure: "invalid-item" };

  const current = lines.find((line) => line.variantId === variantId);
  const total = (current?.quantity ?? 0) + quantity;
  if (total > MAX_LINE_QUANTITY) return { ok: false, failure: "too-many" };
  if (!current) return { ok: true, lines: [...lines, { variantId, quantity }] };
  return { ok: true, lines: lines.map((line) => (line === current ? { variantId, quantity: total } : line)) };
}

/** The new quantity of a line. An example line is named by its variant. */
export function updateExampleLine(lines: readonly ExampleLine[], lineId: string, quantity: number): Change {
  if (!lines.some((line) => line.variantId === lineId)) return { ok: false, failure: "not-found" };
  return { ok: true, lines: lines.map((line) => (line.variantId === lineId ? { ...line, quantity } : line)) };
}

export function removeExampleLine(lines: readonly ExampleLine[], lineId: string): ExampleLine[] {
  return lines.filter((line) => line.variantId !== lineId);
}

function times(money: Money, quantity: number): Money {
  return { ...money, amountCents: money.amountCents * quantity };
}

/** The example cart as the pages show it; a variant the catalogue lost is left out. */
export function exampleCart(locale: Locale, lines: readonly ExampleLine[]): Cart {
  const cartLines: CartLine[] = lines.flatMap(({ variantId, quantity }) => {
    const found = exampleVariant(locale, variantId);
    if (!found) return [];
    const { product, variant } = found;
    const image = product.images[0];
    return [
      {
        id: variantId,
        variantId,
        productTitle: product.title,
        productHandle: product.handle,
        variantTitle: variant.title,
        options: variant.selectedOptions.filter((option) => option.value !== NO_CHOICE),
        ...(image && { image }),
        quantity,
        cost: {
          perUnit: variant.price,
          ...(variant.compareAtPrice && { compareAtPerUnit: variant.compareAtPrice }),
          total: times(variant.price, quantity),
        },
        isExample: true,
      },
    ];
  });

  const subtotalCents = cartLines.reduce((sum, line) => sum + line.cost.total.amountCents, 0);
  const subtotal: Money = { amountCents: subtotalCents, currencyCode: "EUR" };
  return {
    lines: cartLines,
    totalQuantity: cartLines.reduce((sum, line) => sum + line.quantity, 0),
    subtotal,
    total: subtotal,
    warnings: [],
    isExample: true,
  };
}

/** `example-1-variant-1*2.example-3-variant-1*1`: only ids and quantities. */
export function encodeExampleLines(lines: readonly ExampleLine[]): string {
  return lines.map(({ variantId, quantity }) => `${variantId}*${quantity}`).join(".");
}

/** The lines of a cookie value, or null when it is not one this site wrote. */
export function decodeExampleLines(value: string): ExampleLine[] | null {
  if (value === "") return [];
  const entries = value.split(".");
  if (entries.length > MAX_LINES) return null;

  const lines: ExampleLine[] = [];
  for (const entry of entries) {
    const [id, count, ...rest] = entry.split("*");
    const variantId = parseExampleVariantId(id);
    const quantity = /^\d{1,2}$/.test(count ?? "") ? parseQuantity(Number(count)) : null;
    if (rest.length > 0 || !variantId || !quantity) return null;
    if (lines.some((line) => line.variantId === variantId)) return null;
    lines.push({ variantId, quantity });
  }
  return lines;
}
