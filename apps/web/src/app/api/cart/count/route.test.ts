import { beforeEach, describe, expect, test, vi } from "vitest";
import { readCurrentCart } from "@/server/shop/current-cart";
import { GET } from "./route";

vi.mock("@/server/shop/current-cart", () => ({ readCurrentCart: vi.fn() }));

const euros = { amountCents: 0, currencyCode: "EUR" };

beforeEach(() => {
  vi.mocked(readCurrentCart).mockReset();
});

describe("GET /api/cart/count", () => {
  test("answers with the number of items, never stored", async () => {
    vi.mocked(readCurrentCart).mockResolvedValue({
      ok: true,
      cart: { lines: [], totalQuantity: 3, subtotal: euros, total: euros, warnings: [] },
    });

    const response = await GET();

    expect(await response.json()).toEqual({ count: 3 });
    expect(response.headers.get("Cache-Control")).toBe("no-store");
  });

  test("is 0 without a cart, and when the cart cannot be read", async () => {
    vi.mocked(readCurrentCart).mockResolvedValueOnce({ ok: true, cart: null });
    vi.mocked(readCurrentCart).mockResolvedValueOnce({ ok: false, failure: "unavailable" });

    expect(await (await GET()).json()).toEqual({ count: 0 });
    expect(await (await GET()).json()).toEqual({ count: 0 });
  });
});
