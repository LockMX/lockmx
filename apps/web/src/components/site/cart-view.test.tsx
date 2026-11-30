import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, test, vi } from "vitest";
import { CartView, type CartViewLabels } from "@/components/site/cart-view";
import type { Cart } from "@/lib/shop/cart";
import { onCartCount } from "@/lib/site/cart-count";
import { goToCheckout, removeLine, updateLine } from "@/server/shop/cart-actions";

vi.mock("@/server/shop/cart-actions", () => ({
  goToCheckout: vi.fn(),
  removeLine: vi.fn(),
  updateLine: vi.fn(),
}));

const labels: CartViewLabels = {
  empty: "O teu carrinho está vazio.",
  action: "Ir para a loja",
  example: "Exemplo",
  lines: "Artigos no carrinho",
  quantity: "Quantidade",
  decrease: "Diminuir a quantidade",
  increase: "Aumentar a quantidade",
  remove: "Remover",
  subtotal: "Subtotal",
  total: "Total estimado",
  settledAtCheckout: "Os impostos e o envio são calculados no checkout.",
  checkout: "Finalizar compra",
  warnings: {
    "not-enough-stock": "Um artigo não tem stock suficiente.",
    "out-of-stock": "Um artigo esgotou.",
    "unavailable-here": "Um artigo não está disponível para Portugal.",
    other: "A loja alterou o carrinho.",
  },
  failures: {
    "not-found": "O carrinho expirou.",
    "invalid-item": "Não foi possível alterar este artigo.",
    "too-many": "No máximo 10.",
    unavailable: "Não foi possível falar com a loja.",
  },
};

const euros = (amountCents: number) => ({ amountCents, currencyCode: "EUR" });

function cart(quantity: number, overrides: Partial<Cart> = {}): Cart {
  return {
    lines: [
      {
        id: "line-1",
        variantId: "v1",
        productTitle: "Pneu dianteiro",
        productHandle: "pneu",
        variantTitle: "90/100-21",
        options: [{ name: "Medida", value: "90/100-21" }],
        quantity,
        cost: { perUnit: euros(7450), total: euros(7450 * quantity) },
      },
    ],
    totalQuantity: quantity,
    subtotal: euros(7450 * quantity),
    total: euros(7450 * quantity),
    warnings: [],
    ...overrides,
  };
}

function view(current: Cart | null) {
  return render(<CartView cart={current} locale="pt" priceLocale="pt-PT" shopHref="/pt/shop" labels={labels} />);
}

beforeEach(() => {
  for (const action of [goToCheckout, removeLine, updateLine]) vi.mocked(action).mockReset();
});

describe("CartView", () => {
  test("without a cart, says it is empty and leads to the shop", () => {
    view(null);

    expect(screen.getByText("O teu carrinho está vazio.")).toBeTruthy();
    expect(screen.getByRole("link", { name: "Ir para a loja" }).getAttribute("href")).toBe("/pt/shop");
  });

  test("shows each line with its option, and the totals as Shopify returns them", () => {
    const { container } = view(cart(2));

    expect(within(screen.getByRole("region", { name: "Artigos no carrinho" })).getAllByText("Pneu dianteiro").length).toBeGreaterThan(0);
    expect(screen.getByText("90/100-21")).toBeTruthy();
    expect(container.querySelector("[data-cart-total]")?.textContent).toMatch(/149,00/);
    expect(screen.getByText("Os impostos e o envio são calculados no checkout.")).toBeTruthy();
  });

  test("a change of quantity shows the totals the server answers with, and tells the header", async () => {
    vi.mocked(updateLine).mockResolvedValue({ ok: true, cart: cart(3) });
    const counts: number[] = [];
    const stop = onCartCount((count) => counts.push(count));
    const { container } = view(cart(2));

    await userEvent.click(screen.getByRole("button", { name: "Aumentar a quantidade" }));

    await waitFor(() => expect(updateLine).toHaveBeenCalledExactlyOnceWith("pt", "line-1", 3));
    await waitFor(() => expect(container.querySelector("[data-cart-total]")?.textContent).toMatch(/223,50/));
    expect(counts).toEqual([3]);
    stop();
  });

  test("removing the last line leaves the cart empty", async () => {
    vi.mocked(removeLine).mockResolvedValue({ ok: true, cart: cart(0, { lines: [], totalQuantity: 0 }) });
    view(cart(1));

    await userEvent.click(screen.getByRole("button", { name: /^Remover/ }));

    expect(await screen.findByText("O teu carrinho está vazio.")).toBeTruthy();
    expect(removeLine).toHaveBeenCalledWith("pt", "line-1");
  });

  test("shows the warnings of the cart", () => {
    view(cart(1, { warnings: ["out-of-stock"] }));

    expect(screen.getByText("Um artigo esgotou.")).toBeTruthy();
  });

  test("marks an example cart", () => {
    view(cart(1, { isExample: true }));

    expect(screen.getByText("Exemplo")).toBeTruthy();
  });

  // No answer of the action's own: no network, or the firewall's 429 (ADR 0016).
  test("a change that never reached the store says so, and keeps the cart", async () => {
    vi.mocked(removeLine).mockRejectedValue(new Error("An unexpected response was received from the server."));
    view(cart(1));

    await userEvent.click(screen.getByRole("button", { name: /^Remover/ }));

    expect((await screen.findByRole("alert")).textContent).toBe("Não foi possível falar com a loja.");
    expect(screen.getByRole("button", { name: /^Remover/ })).toBeTruthy();
  });

  test("a checkout that never reached the store says so", async () => {
    vi.mocked(goToCheckout).mockRejectedValue(new Error("Failed to fetch"));
    view(cart(1));

    await userEvent.click(screen.getByRole("button", { name: "Finalizar compra" }));

    expect((await screen.findByRole("alert")).textContent).toBe("Não foi possível falar com a loja.");
  });

  test("goes to checkout, and says why when it cannot", async () => {
    vi.mocked(goToCheckout).mockResolvedValue({ ok: false, failure: "unavailable" });
    view(cart(1));

    await userEvent.click(screen.getByRole("button", { name: "Finalizar compra" }));

    expect(goToCheckout).toHaveBeenCalledWith("pt");
    expect((await screen.findByRole("alert")).textContent).toBe("Não foi possível falar com a loja.");
  });
});
