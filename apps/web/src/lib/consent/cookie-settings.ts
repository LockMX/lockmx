// The footer's "Cookie settings" asks the banner to open on its second layer
// (spec 008, decision 11). A browser event, like `cart-count.ts`, so the two
// need not share a parent.

const EVENT = "lockmx:cookie-settings";

export function openCookieSettings(): void {
  window.dispatchEvent(new Event(EVENT));
}

/** Calls `listener` on each request; gives back what stops listening. */
export function onOpenCookieSettings(listener: () => void): () => void {
  window.addEventListener(EVENT, listener);
  return () => window.removeEventListener(EVENT, listener);
}
