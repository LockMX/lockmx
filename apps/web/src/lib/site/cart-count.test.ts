import { describe, expect, test, vi } from "vitest";
import { announceCartCount, onCartCount } from "@/lib/site/cart-count";

describe("the cart count", () => {
  test("reaches every listener until it stops listening", () => {
    const listener = vi.fn();
    const stop = onCartCount(listener);

    announceCartCount(3);
    stop();
    announceCartCount(4);

    expect(listener).toHaveBeenCalledExactlyOnceWith(3);
  });
});
