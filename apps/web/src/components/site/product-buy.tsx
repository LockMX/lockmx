"use client";

import { useId, useState, useTransition } from "react";
import { summaryPrice } from "@/components/site/product-price";
import { reachCart } from "@/components/site/reach-cart";
import { StockStatus, type StockStatusLabels } from "@/components/site/stock-status";
import { Button, ButtonLink, Price, QuantityStepper, Radio, Toast, Toaster } from "@/components/ui";
import type { Locale } from "@/lib/i18n/config";
import { MAX_LINE_QUANTITY, type CartFailure, type CartWarning } from "@/lib/shop/cart";
import type { ProductDetail, ProductVariant } from "@/lib/shop/product";
import { stockState } from "@/lib/shop/stock-state";
import { choiceOptions, selectionOf, variantFor, type Selection } from "@/lib/shop/variant-choice";
import { shownVariant } from "@/lib/shop/variants";
import { announceCartCount } from "@/lib/site/cart-count";
import { addToCart } from "@/server/shop/cart-actions";

export type ProductBuyLabels = {
  example: string;
  compareAt: string;
  current: string;
  from: string;
  /** With `{sku}`. */
  sku: string;
  stock: StockStatusLabels;
  buy: {
    quantity: string;
    decrease: string;
    increase: string;
    add: string;
    added: string;
    viewCart: string;
    close: string;
    notifications: string;
    /** With `{option}`: no value of it is chosen yet. */
    choose: string;
    noCombination: string;
    notForSale: string;
    /** The question of a product made to measure (decision 7). */
    vehicle: string;
    otherVehicle: string;
    payment: string;
    /** Goods made to measure have no right of withdrawal (open point 5). */
    noWithdrawal: string;
    failures: Record<CartFailure, string>;
    /** What the store changed in the addition, for example less stock than asked. */
    warnings: Record<CartWarning, string>;
  };
};

type ProductBuyProps = {
  product: ProductDetail;
  locale: Locale;
  /** The locale amounts are written in, for example `pt-PT`. */
  priceLocale: string;
  labels: ProductBuyLabels;
  cartHref: string;
  /** The names of the payment methods the store takes; left out when unknown. */
  payment?: readonly string[];
  /** What "Outra viatura" shows (T10). */
  quote?: React.ReactNode;
};

/** The value of "Outra viatura": no vehicle of the store is called so. */
export const OTHER_VEHICLE = "lockmx:other-vehicle";

// A product with one variant has it chosen; otherwise the buyer chooses.
function initialSelection(product: ProductDetail): Selection {
  const [only] = product.variants;
  return product.variants.length === 1 && only ? selectionOf(only) : {};
}

/**
 * The buying controls of a product (spec 007, T8): the choice of a variant,
 * whose price and stock follow it, the quantity, and "Adicionar ao carrinho",
 * which adds through a Server Action and shows a toast with "Ver carrinho".
 * The button says why it cannot add. On a phone a bar at the bottom repeats the
 * price and the button.
 */
export function ProductBuy({ product, locale, priceLocale, labels, cartHref, payment, quote }: ProductBuyProps) {
  const { buy } = labels;
  const options = choiceOptions(product.options);
  const [selection, setSelection] = useState<Selection>(() => initialSelection(product));
  const [quantity, setQuantity] = useState(1);
  const [toast, setToast] = useState<{ warnings: readonly CartWarning[] } | null>(null);
  const [failure, setFailure] = useState<CartFailure | null>(null);
  const [pending, startTransition] = useTransition();
  const reasonId = useId();

  const vehicleOption = product.madeToMeasure ? options[0]?.name : undefined;
  const otherVehicle = vehicleOption !== undefined && selection[vehicleOption] === OTHER_VEHICLE;
  const missing = options.find((option) => selection[option.name] === undefined);
  // A product with no choice has its one variant chosen.
  const chosen: ProductVariant | undefined =
    options.length === 0
      ? shownVariant(product.variants)
      : otherVehicle || missing
        ? undefined
        : variantFor(product.variants, selection);
  // Until the buyer chooses, the stock and reference of the variant the page
  // shows (T3 notes).
  const shown = chosen ?? shownVariant(product.variants);

  const reason = otherVehicle
    ? undefined
    : missing
      ? buy.choose.replace("{option}", vehicleOption === missing.name ? buy.vehicle : missing.name)
      : !chosen
        ? buy.noCombination
        : !chosen.availableForSale
          ? buy.notForSale
          : undefined;

  // The chosen variant's price; before a choice, the product's, "Desde" when
  // the variants do not all cost the same (decision 10).
  const price = summaryPrice(
    chosen ? { ...product, price: chosen.price, compareAtPrice: chosen.compareAtPrice } : product,
    priceLocale,
    labels,
  );
  const showFrom = !chosen && product.priceVaries;

  function choose(name: string, value: string) {
    setSelection((current) => ({ ...current, [name]: value }));
    setFailure(null);
  }

  function add() {
    if (!chosen || reason) return;
    setFailure(null);
    startTransition(async () => {
      const result = await reachCart(() => addToCart(locale, chosen.id, quantity));
      if (!result.ok) {
        setFailure(result.failure);
        return;
      }
      announceCartCount(result.cart.totalQuantity);
      setToast({ warnings: result.cart.warnings });
    });
  }

  const addButton = (className?: string) => (
    <Button
      type="button"
      fullWidth
      loading={pending}
      disabled={reason !== undefined}
      aria-describedby={reason ? reasonId : undefined}
      onClick={add}
      className={className}
    >
      {buy.add}
    </Button>
  );

  const priceLine = (
    <p className="flex items-baseline gap-2">
      {showFrom && <span className="text-md text-text-muted">{labels.from}</span>}
      <Price {...price} size="lg" />
    </p>
  );

  return (
    <div data-product-buy className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        {priceLine}
        {shown?.sku && (
          <p className="font-mono text-xs text-text-muted">{labels.sku.replace("{sku}", shown.sku)}</p>
        )}
      </div>
      {shown && !otherVehicle && <StockStatus state={stockState(shown)} labels={labels.stock} />}

      {options.map((option) => {
        const isVehicle = option.name === vehicleOption;
        const values = option.values.map((value) => ({ value, label: value }));
        return (
          <Radio
            key={option.name}
            legend={isVehicle ? buy.vehicle : option.name}
            name={`${reasonId}-${option.name}`}
            variant="card"
            direction="row"
            value={selection[option.name] ?? ""}
            onChange={(event) => choose(option.name, event.target.value)}
            options={isVehicle ? [...values, { value: OTHER_VEHICLE, label: buy.otherVehicle }] : values}
          />
        );
      })}

      {otherVehicle ? (
        quote
      ) : (
        <div className="flex flex-col gap-3">
          {product.madeToMeasure && (
            <p data-no-withdrawal className="text-sm text-text-muted">
              {buy.noWithdrawal}
            </p>
          )}
          <div className="flex items-center gap-3">
            <QuantityStepper
              label={buy.quantity}
              decreaseLabel={buy.decrease}
              increaseLabel={buy.increase}
              min={1}
              max={MAX_LINE_QUANTITY}
              value={quantity}
              onChange={setQuantity}
              hideDecreaseAtMin
            />
            {addButton("hidden lg:inline-flex")}
          </div>
          {reason && (
            <p id={reasonId} className="text-sm text-text-muted">
              {reason}
            </p>
          )}
          {failure && (
            <p role="alert" className="text-sm font-semibold text-status-danger">
              {buy.failures[failure]}
            </p>
          )}
        </div>
      )}

      {payment && payment.length > 0 && (
        <div className="flex flex-col gap-1 border-t border-border-subtle pt-4 text-sm">
          <p className="font-semibold text-text-strong">{buy.payment}</p>
          <p className="text-text-muted">{payment.join(" · ")}</p>
        </div>
      )}

      {/* The phone's bar: the price and the button, always at hand. */}
      {!otherVehicle && (
        <div
          data-buy-bar
          className="fixed inset-x-0 bottom-0 z-(--z-overlay) flex items-center gap-4 border-t border-border-subtle bg-surface-page px-gutter py-3 lg:hidden"
        >
          <div className="shrink-0">{priceLine}</div>
          {addButton("min-w-0 flex-1")}
        </div>
      )}

      <Toaster label={buy.notifications}>
        {toast && (
          <Toast
            tone={toast.warnings.length > 0 ? "info" : "success"}
            title={buy.added}
            {...(toast.warnings.length > 0 && {
              message: toast.warnings.map((warning) => buy.warnings[warning]).join(" "),
            })}
            closeLabel={buy.close}
            onClose={() => setToast(null)}
            action={
              <ButtonLink href={cartHref} size="sm">
                {buy.viewCart}
              </ButtonLink>
            }
          />
        )}
      </Toaster>
    </div>
  );
}
