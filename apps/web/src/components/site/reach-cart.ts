/**
 * Calls a cart action from the browser. A Server Action rejects when no answer
 * of its own comes back: no network, or the hosting firewall's 429 over the
 * rate limit (ADR 0016). That is the store not reached, said in the page like
 * any other failure, never thrown to the error page.
 */
export async function reachCart<T>(call: () => Promise<T>): Promise<T | { ok: false; failure: "unavailable" }> {
  try {
    return await call();
  } catch {
    return { ok: false, failure: "unavailable" };
  }
}
