"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { reachCart } from "@/components/site/reach-cart";
import { Badge, Button, ButtonLink, CartLine, Price } from "@/components/ui";
import type { Locale } from "@/lib/i18n/config";
import { MAX_LINE_QUANTITY, type Cart, type CartFailure, type CartWarning } from "@/lib/shop/cart";
import { announceCartCount } from "@/lib/site/cart-count";
import { goToCheckout, removeLine, updateLine, type CartActionResult } from "@/server/shop/cart-actions";

export type CartViewLabels = {
  empty: string;
  action: string;
  example: string;
  lines: string;
  quantity: string;
  decrease: string;
  increase: string;
  remove: string;
  subtotal: string;
  total: string;
  /** Tax and shipping are settled at checkout (spec 007, open point 4). */
  settledAtCheckout: string;
  checkout: string;
  warnings: Record<CartWarning, string>;
  failures: Record<CartFailure, string>;
};

type CartViewProps = {
  /** The cart as the server read it; null when there is none. */
  cart: Cart | null;
  locale: Locale;
  /** The locale amounts are written in, for example `pt-PT`. */
  priceLocale: string;
  shopHref: string;
  labels: CartViewLabels;
};

// A quantity typed in the field changes on each key (typing 10 gives 1, then
// 10): the last one is sent once the typing stops (`../design/components.md`).
const QUANTITY_DELAY_MS = 400;

function variantLine(line: Cart["lines"][number]): string | undefined {
  const values = line.options.map((option) => option.value);
  return values.length > 0 ? values.join(" / ") : undefined;
}

/**
 * The cart page (spec 007, T9): the lines, whose quantity and removal go
 * through the cart actions, the totals as Shopify returns them, its warnings,
 * and "Finalizar compra", which leads to Shopify's checkout. Every change
 * shows the cart the server answers with, never one worked out here.
 */
export function CartView({ cart: initial, locale, priceLocale, shopHref, labels }: CartViewProps) {
  const [cart, setCart] = useState(initial);
  const [failure, setFailure] = useState<CartFailure | null>(null);
  const [pending, startTransition] = useTransition();
  const timers = useRef(new Map<string, ReturnType<typeof setTimeout>>());

  useEffect(() => {
    const pendingTimers = timers.current;
    return () => pendingTimers.forEach((timer) => clearTimeout(timer));
  }, []);

  function apply(action: () => Promise<CartActionResult>) {
    setFailure(null);
    startTransition(async () => {
      const result = await reachCart(action);
      if (!result.ok) {
        setFailure(result.failure);
        if (result.failure === "not-found") setCart(null);
        return;
      }
      setCart(result.cart);
      announceCartCount(result.cart.totalQuantity);
    });
  }

  function changeQuantity(lineId: string, quantity: number) {
    clearTimeout(timers.current.get(lineId));
    timers.current.set(
      lineId,
      setTimeout(() => {
        timers.current.delete(lineId);
        apply(() => updateLine(locale, lineId, quantity));
      }, QUANTITY_DELAY_MS),
    );
  }

  function checkout() {
    setFailure(null);
    startTransition(async () => {
      const result = await reachCart(() => goToCheckout(locale));
      if (!result.ok) setFailure(result.failure);
    });
  }

  const failureMessage = failure && (
    <p role="alert" className="text-sm font-semibold text-status-danger">
      {labels.failures[failure]}
    </p>
  );

  if (!cart || cart.lines.length === 0) {
    return (
      <div className="flex flex-col gap-6">
        {failureMessage}
        <p className="text-lg leading-body">{labels.empty}</p>
        <div>
          <ButtonLink href={shopHref} iconRight="arrow-right">
            {labels.action}
          </ButtonLink>
        </div>
      </div>
    );
  }

  const money = (amountCents: number) => ({ amountCents, currency: cart.total.currencyCode, locale: priceLocale });

  return (
    <div data-cart className="grid items-start gap-10 lg:grid-cols-[2fr_1fr]">
      <section aria-label={labels.lines} className="flex flex-col divide-y divide-border-subtle">
        {cart.lines.map((line) => (
          <CartLine
            key={line.id}
            title={line.productTitle}
            meta={variantLine(line)}
            {...(line.image && { image: { src: line.image.url } })}
            quantity={line.quantity}
            lineTotalCents={line.cost.total.amountCents}
            currency={line.cost.total.currencyCode}
            locale={priceLocale}
            quantityLabel={labels.quantity}
            decreaseLabel={labels.decrease}
            increaseLabel={labels.increase}
            max={MAX_LINE_QUANTITY}
            onQuantityChange={(quantity) => changeQuantity(line.id, quantity)}
            removeLabel={labels.remove}
            onRemove={() => apply(() => removeLine(locale, line.id))}
          />
        ))}
      </section>

      <div aria-busy={pending} className="flex flex-col gap-4 rounded-md bg-surface-subtle p-6">
        {cart.isExample && (
          <div>
            <Badge tone="inverse" variant="solid">
              {labels.example}
            </Badge>
          </div>
        )}
        <dl className="flex flex-col gap-2">
          <div className="flex items-baseline justify-between gap-4">
            <dt>{labels.subtotal}</dt>
            <dd data-cart-subtotal>
              <Price {...money(cart.subtotal.amountCents)} />
            </dd>
          </div>
          <div className="flex items-baseline justify-between gap-4 font-semibold text-text-strong">
            <dt>{labels.total}</dt>
            <dd data-cart-total>
              <Price {...money(cart.total.amountCents)} size="lg" />
            </dd>
          </div>
        </dl>
        <p className="text-sm text-text-muted">{labels.settledAtCheckout}</p>
        {cart.warnings.length > 0 && (
          <ul className="flex flex-col gap-1 text-sm">
            {cart.warnings.map((warning) => (
              <li key={warning}>{labels.warnings[warning]}</li>
            ))}
          </ul>
        )}
        {failureMessage}
        <Button type="button" fullWidth loading={pending} onClick={checkout}>
          {labels.checkout}
        </Button>
      </div>
    </div>
  );
}
