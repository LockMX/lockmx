import type { PriceAmount } from "@/components/ui";
import type { ProductSummary } from "@/lib/shop/product";

type ProductPriceLabels = {
  /** Read before the price before a reduction, for example "Antes". */
  compareAt: string;
  /** Read before the reduced price, for example "Agora". */
  current: string;
};

// The price of a product as a card and its page show it: the lowest, and the
// price before a reduction only when every variant costs the same.
export function summaryPrice(
  product: ProductSummary,
  locale: string,
  labels: ProductPriceLabels,
): PriceAmount {
  const price = {
    amountCents: product.price.amountCents,
    currency: product.price.currencyCode,
    locale,
  };
  if (!product.compareAtPrice) return price;

  return {
    ...price,
    compareAtCents: product.compareAtPrice.amountCents,
    compareAtLabel: labels.compareAt,
    currentLabel: labels.current,
  };
}
