// The number of items in the cart, told by whatever changed the cart to the
// header's cart button, without a reload (spec 007, T8 and T9). A browser
// event, so the two need not share a parent.

const EVENT = "lockmx:cart-count";

export function announceCartCount(count: number): void {
  window.dispatchEvent(new CustomEvent<number>(EVENT, { detail: count }));
}

/** Calls `listener` with each new count; gives back what stops listening. */
export function onCartCount(listener: (count: number) => void): () => void {
  const handle = (event: Event) => listener((event as CustomEvent<number>).detail);
  window.addEventListener(EVENT, handle);
  return () => window.removeEventListener(EVENT, handle);
}
