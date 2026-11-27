// Sources (bundled Next.js docs): 01-app/01-getting-started/15-route-handlers.md,
// a Route Handler is not cached by default; 01-app/03-api-reference/04-functions/cookies.md,
// reading the cookies makes it run for every request.
import { readCurrentCart } from "@/server/shop/current-cart";

// The number of items in the visitor's cart, for the header (spec 007, T7 and
// T9). The browser asks for it after the page loads, so the pages stay
// static. Only the number: never the cart or its id. The language does not
// change the count.
export async function GET() {
  const current = await readCurrentCart("pt");
  const count = current.ok ? (current.cart?.totalQuantity ?? 0) : 0;
  return Response.json({ count }, { headers: { "Cache-Control": "no-store" } });
}
