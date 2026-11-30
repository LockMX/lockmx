import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, test, vi } from "vitest";
import { ProductBuy, type ProductBuyLabels } from "@/components/site/product-buy";
import type { ProductDetail, ProductVariant } from "@/lib/shop/product";
import { onCartCount } from "@/lib/site/cart-count";
import { addToCart } from "@/server/shop/cart-actions";

vi.mock("@/server/shop/cart-actions", () => ({ addToCart: vi.fn() }));

const labels: ProductBuyLabels = {
  example: "Exemplo",
  compareAt: "Antes",
  current: "Agora",
  from: "Desde",
  sku: "Ref. {sku}",
  stock: {
    "in-stock": { title: "Pronto a enviar", line: "Em stock" },
    "on-order": { title: "Sem stock de momento", line: "Disponível para envio brevemente" },
    unavailable: { title: "Sem stock previsto", line: "Sem stock" },
  },
  buy: {
    quantity: "Quantidade",
    decrease: "Menos um",
    increase: "Mais um",
    add: "Adicionar ao carrinho",
    added: "Adicionado ao carrinho",
    viewCart: "Ver carrinho",
    close: "Fechar",
    notifications: "Notificações",
    choose: "Escolhe: {option}",
    noCombination: "Esta combinação não existe.",
    notForSale: "Esta opção não está à venda.",
    vehicle: "Qual a tua viatura?",
    otherVehicle: "Outra viatura",
    payment: "Pagamento",
    noWithdrawal: "Feito à medida: sem direito de livre resolução.",
    failures: {
      "not-found": "O carrinho expirou.",
      "invalid-item": "Este produto não pode ser adicionado.",
      "too-many": "No máximo 10 de cada produto.",
      unavailable: "Não foi possível adicionar.",
    },
    warnings: {
      "not-enough-stock": "Sem stock suficiente: a quantidade foi ajustada.",
      "out-of-stock": "Esgotou.",
      "unavailable-here": "Não disponível para Portugal.",
      other: "A loja alterou o carrinho.",
    },
  },
};

const euros = (amountCents: number) => ({ amountCents, currencyCode: "EUR" });

function variant(id: string, options: Record<string, string>, overrides: Partial<ProductVariant> = {}): ProductVariant {
  return {
    id,
    title: Object.values(options).join(" / "),
    sku: `SKU-${id}`,
    selectedOptions: Object.entries(options).map(([name, value]) => ({ name, value })),
    price: euros(8900),
    availableForSale: true,
    currentlyNotInStock: false,
    ...overrides,
  };
}

function product(overrides: Partial<ProductDetail> = {}): ProductDetail {
  return {
    id: "p1",
    handle: "suporte",
    title: "Suporte",
    productType: "Sistema modular",
    price: euros(8900),
    priceVaries: false,
    availableForSale: true,
    isExample: false,
    images: [],
    description: [],
    options: [{ name: "Title", values: ["Default Title"] }],
    variants: [variant("v1", { Title: "Default Title" })],
    seo: {},
    madeToMeasure: false,
    highlights: [],
    specifications: [],
    ...overrides,
  };
}

const tyre = product({
  price: euros(7000),
  priceVaries: true,
  options: [{ name: "Medida", values: ["110/90-19", "120/80-19", "130/70-18"] }],
  variants: [
    variant("a", { Medida: "110/90-19" }, { price: euros(7000) }),
    variant("b", { Medida: "120/80-19" }, { price: euros(8500), currentlyNotInStock: true }),
    variant("c", { Medida: "130/70-18" }, { availableForSale: false }),
  ],
});

function view(detail: ProductDetail, extra: Partial<React.ComponentProps<typeof ProductBuy>> = {}) {
  return render(
    <ProductBuy product={detail} locale="pt" priceLocale="pt-PT" labels={labels} cartHref="/pt/cart" {...extra} />,
  );
}

function addButton() {
  return screen.getAllByRole("button", { name: "Adicionar ao carrinho" })[0]!;
}

beforeEach(() => {
  vi.mocked(addToCart).mockReset();
});

describe("ProductBuy", () => {
  test("adds the variant and the quantity, says so with a way to the cart, and tells the header", async () => {
    vi.mocked(addToCart).mockResolvedValue({
      ok: true,
      cart: { lines: [], totalQuantity: 2, subtotal: euros(17800), total: euros(17800), warnings: [] },
    });
    const counts: number[] = [];
    const stop = onCartCount((count) => counts.push(count));
    view(product());

    await userEvent.click(screen.getByRole("button", { name: "Mais um" }));
    await userEvent.click(addButton());

    expect(addToCart).toHaveBeenCalledExactlyOnceWith("pt", "v1", 2);
    const toast = await screen.findByRole("status");
    expect(within(toast).getByText("Adicionado ao carrinho")).toBeTruthy();
    expect(within(toast).getByRole("link", { name: "Ver carrinho" }).getAttribute("href")).toBe("/pt/cart");
    expect(counts).toEqual([2]);
    stop();
  });

  // Shopify adds only what is in stock and says so in a warning (seen on the
  // store on 2026-11-30: 3 asked, 2 added, MERCHANDISE_NOT_ENOUGH_STOCK).
  test("an addition the store changed says what changed", async () => {
    vi.mocked(addToCart).mockResolvedValue({
      ok: true,
      cart: { lines: [], totalQuantity: 2, subtotal: euros(17800), total: euros(17800), warnings: ["not-enough-stock"] },
    });
    view(product());

    await userEvent.click(addButton());

    const toast = await screen.findByRole("status");
    expect(within(toast).getByText("Adicionado ao carrinho")).toBeTruthy();
    expect(within(toast).getByText("Sem stock suficiente: a quantidade foi ajustada.")).toBeTruthy();
  });

  // A Server Action rejects when no answer of its own comes back: no network,
  // or the firewall's 429 over the rate limit (ADR 0016).
  test("an addition that never reached the store says so, and the page stays", async () => {
    vi.mocked(addToCart).mockRejectedValue(new Error("An unexpected response was received from the server."));
    view(product());

    await userEvent.click(addButton());

    expect((await screen.findByRole("alert")).textContent).toBe("Não foi possível adicionar.");
    await waitFor(() => expect(addButton().hasAttribute("disabled")).toBe(false));
  });

  test("a failed addition says why", async () => {
    vi.mocked(addToCart).mockResolvedValue({ ok: false, failure: "too-many" });
    view(product());

    await userEvent.click(addButton());

    expect((await screen.findByRole("alert")).textContent).toBe("No máximo 10 de cada produto.");
  });

  test("a product with no choice shows no choice", () => {
    view(product());

    expect(screen.queryByRole("radio")).toBeNull();
    expect(addButton().hasAttribute("disabled")).toBe(false);
  });

  test("before a choice: 'Desde', and the button says what to choose", () => {
    view(tyre);

    expect(screen.getAllByText("Desde").length).toBeGreaterThan(0);
    expect(addButton().hasAttribute("disabled")).toBe(true);
    expect(screen.getByText("Escolhe: Medida").id).toBe(addButton().getAttribute("aria-describedby"));
  });

  test("the price, the stock and the reference follow the variant chosen", async () => {
    const { container } = view(tyre);

    await userEvent.click(screen.getByRole("radio", { name: "120/80-19" }));

    expect(screen.queryByText("Desde")).toBeNull();
    expect(container.querySelector("[data-product-buy] [data-price]")?.textContent ?? container.textContent).toMatch(/85,00/);
    expect(container.querySelector("[data-stock]")?.getAttribute("data-stock")).toBe("on-order");
    expect(screen.getByText("Ref. SKU-b")).toBeTruthy();
    expect(addButton().hasAttribute("disabled")).toBe(false);
  });

  test("a variant not for sale cannot be added, and the button says why", async () => {
    view(tyre);

    await userEvent.click(screen.getByRole("radio", { name: "130/70-18" }));

    expect(addButton().hasAttribute("disabled")).toBe(true);
    expect(screen.getByText("Esta opção não está à venda.")).toBeTruthy();
  });

  test("a product made to measure asks for the vehicle, with 'Outra viatura' last, which shows the quote", async () => {
    const vans = product({
      madeToMeasure: true,
      options: [{ name: "Viatura", values: ["Renault Trafic", "Ford Transit"] }],
      variants: [variant("t", { Viatura: "Renault Trafic" }), variant("f", { Viatura: "Ford Transit" })],
    });
    view(vans, { quote: <p>Pedido de orçamento</p> });

    const group = screen.getByRole("group", { name: "Qual a tua viatura?" });
    const choices = within(group).getAllByRole("radio").map((radio) => radio.getAttribute("aria-labelledby"));
    expect(choices).toHaveLength(3);
    expect(within(group).getAllByRole("radio").at(-1)).toBe(within(group).getByRole("radio", { name: "Outra viatura" }));

    await userEvent.click(within(group).getByRole("radio", { name: "Outra viatura" }));

    expect(screen.getByText("Pedido de orçamento")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Adicionar ao carrinho" })).toBeNull();
  });

  // Open point 5: goods made to the buyer's specifications have no right of
  // withdrawal (DL 24/2014, art. 17.º), said before buying.
  test("a product made to measure says, before buying, that it has no right of withdrawal", () => {
    view(
      product({
        madeToMeasure: true,
        options: [{ name: "Viatura", values: ["Renault Trafic"] }],
        variants: [variant("t", { Viatura: "Renault Trafic" })],
      }),
    );

    expect(screen.getByText("Feito à medida: sem direito de livre resolução.")).toBeTruthy();
  });

  test("any other product says nothing of it", () => {
    view(product());

    expect(screen.queryByText("Feito à medida: sem direito de livre resolução.")).toBeNull();
  });

  test("the quantity goes from 1 to 10, its minus hidden at 1", async () => {
    view(product());

    const field = screen.getByRole("spinbutton", { name: "Quantidade" });
    expect(field.getAttribute("aria-valuemin")).toBe("1");
    expect(field.getAttribute("aria-valuemax")).toBe("10");
    expect(document.querySelector('button[aria-label="Menos um"]')?.className).toMatch(/invisible/);
  });

  test("lists the payment methods when they are known", () => {
    view(product(), { payment: ["Visa", "Mastercard"] });

    expect(screen.getByText("Pagamento")).toBeTruthy();
    expect(screen.getByText("Visa · Mastercard")).toBeTruthy();
  });

  test("leaves the payment row out when they are not known", () => {
    view(product());

    expect(screen.queryByText("Pagamento")).toBeNull();
  });
});
