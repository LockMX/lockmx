"use client";

import { useEffect, useState } from "react";
import { onCartCount } from "@/lib/site/cart-count";

/**
 * The number of items in the visitor's cart, for the header (spec 007, T8 and
 * T9): asked for after the page loads, so the pages stay static and never read
 * the cookie, then kept up to date by the cart actions. 0 until it is known
 * and when the answer fails.
 */
export function useCartCount(): number {
  const [count, setCount] = useState(0);

  useEffect(() => {
    let current = true;
    const stop = onCartCount((next) => {
      current = false;
      setCount(next);
    });
    fetch("/api/cart/count", { cache: "no-store" })
      .then((response) => (response.ok ? response.json() : null))
      .then((body: { count?: unknown } | null) => {
        if (current && Number.isInteger(body?.count)) setCount(body!.count as number);
      })
      .catch(() => {});
    return () => {
      current = false;
      stop();
    };
  }, []);

  return count;
}
