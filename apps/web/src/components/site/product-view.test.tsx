import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, test, vi } from "vitest";
import { ProductView, type ProductViewLabels } from "@/components/site/product-view";
import type { ProductDetail, ProductVariant } from "@/lib/shop/product";

vi.mock("@/server/shop/cart-actions", () => ({ addToCart: vi.fn() }));

const labels: ProductViewLabels = {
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
  highlights: "Características principais",
  description: "Descrição",
  specifications: "Especificações",
  photos: "Fotografias",
  photo: "{title}, fotografia {index} de {total}",
  enlarge: "Ver em grande: {photo}",
  buy: {
    quantity: "Quantidade",
    decrease: "Diminuir a quantidade",
    increase: "Aumentar a quantidade",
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
    noWithdrawal: "Sem direito de livre resolução.",
    failures: {
      "not-found": "O carrinho expirou.",
      "invalid-item": "Não pode ser adicionado.",
      "too-many": "No máximo 10.",
      unavailable: "Não foi possível.",
    },
    warnings: {
      "not-enough-stock": "Sem stock suficiente.",
      "out-of-stock": "Esgotou.",
      "unavailable-here": "Não disponível para Portugal.",
      other: "A loja alterou o carrinho.",
    },
  },
  quote: {
    intro: "Diz-nos a tua viatura.",
    make: "Marca",
    model: "Modelo",
    year: "Ano",
    notes: "Notas",
    required: "Obrigatório",
    missing: "Falta preencher: {fields}",
    prepare: "Preparar email",
    prepared: "Envia para {to}:",
    copy: "Copiar texto",
    copied: "Copiado",
    email: {
      subject: "Pedido de orçamento: {product}",
      product: "Produto",
      sku: "Ref.",
      make: "Marca",
      model: "Modelo",
      year: "Ano",
      notes: "Notas",
    },
  },
  viewer: {
    name: "Fotografias de {title}",
    counter: "{index} de {total}",
    previous: "Fotografia anterior",
    next: "Fotografia seguinte",
    thumbnails: "Miniaturas",
    close: "Fechar",
  },
};

function variant(overrides: Partial<ProductVariant> = {}): ProductVariant {
  return {
    id: "v1",
    title: "Default Title",
    sku: "LMX-CAB-3",
    selectedOptions: [{ name: "Title", value: "Default Title" }],
    price: { amountCents: 6599, currencyCode: "EUR" },
    availableForSale: true,
    currentlyNotInStock: false,
    ...overrides,
  };
}

function product(overrides: Partial<ProductDetail> = {}): ProductDetail {
  return {
    id: "p1",
    handle: "cabide",
    title: "Cabide modular",
    productType: "Suporte",
    price: { amountCents: 6599, currencyCode: "EUR" },
    priceVaries: false,
    availableForSale: true,
    isExample: false,
    images: [],
    description: [{ kind: "paragraph", content: [{ kind: "text", text: "Um cabide com 3 ganchos." }] }],
    options: [{ name: "Title", values: ["Default Title"] }],
    variants: [variant()],
    seo: {},
    madeToMeasure: false,
    highlights: ["Montagem sem furos", "Aço inox"],
    specifications: [{ label: "Peso", value: "1,2 kg" }],
    ...overrides,
  };
}

function view(detail: ProductDetail) {
  return render(<ProductView product={detail} locale="pt" priceLocale="pt-PT" labels={labels} cartHref="/pt/cart" />);
}

function column(): HTMLElement {
  return document.querySelector<HTMLElement>("[data-product-buying]")!;
}

describe("ProductView, the buying column", () => {
  test("shows the type, the SKU and the title as the page heading", () => {
    view(product());

    expect(screen.getByRole("heading", { level: 1, name: "Cabide modular" })).toBeTruthy();
    expect(within(column()).getByText("Suporte")).toBeTruthy();
    expect(within(column()).getByText("Ref. LMX-CAB-3")).toBeTruthy();
  });

  test("leaves out the SKU when the variant has none", () => {
    view(product({ variants: [variant({ sku: undefined })] }));

    expect(within(column()).queryByText(/Ref\./)).toBeNull();
  });

  test("shows the price, without 'Desde' when every variant costs the same", () => {
    view(product());

    expect(within(column()).getAllByText(/65,99/).length).toBeGreaterThan(0);
    expect(within(column()).queryByText("Desde")).toBeNull();
  });

  test("says 'Desde' before the lowest price when the variants do not all cost the same", () => {
    view(
      product({
        priceVaries: true,
        options: [{ name: "Medida", values: ["S", "M"] }],
        variants: [
          variant({ id: "s", selectedOptions: [{ name: "Medida", value: "S" }] }),
          variant({ id: "m", selectedOptions: [{ name: "Medida", value: "M" }], price: { amountCents: 7599, currencyCode: "EUR" } }),
        ],
      }),
    );

    expect(within(column()).getAllByText("Desde").length).toBeGreaterThan(0);
  });

  test("shows a reduced price with the price before it", () => {
    const compareAtPrice = { amountCents: 7999, currencyCode: "EUR" };
    view(product({ compareAtPrice, variants: [variant({ compareAtPrice })] }));

    expect(within(column()).getAllByText(/79,99/).length).toBeGreaterThan(0);
  });

  test.each([
    [{ availableForSale: true, currentlyNotInStock: false }, "Pronto a enviar"],
    [{ availableForSale: true, currentlyNotInStock: true }, "Sem stock de momento"],
    [{ availableForSale: false, currentlyNotInStock: false }, "Sem stock previsto"],
  ])("shows the stock of the variant shown (%o)", (state, title) => {
    view(product({ variants: [variant(state)], availableForSale: state.availableForSale }));

    expect(within(column()).getByText(title)).toBeTruthy();
  });

  // Until the buyer chooses (T8), the first variant for sale.
  test("shows the SKU and the stock of the first variant for sale", () => {
    view(
      product({
        variants: [
          variant({ id: "a", sku: "A", availableForSale: false }),
          variant({ id: "b", sku: "B", currentlyNotInStock: true }),
        ],
      }),
    );

    expect(within(column()).getByText("Ref. B")).toBeTruthy();
    expect(within(column()).getByText("Sem stock de momento")).toBeTruthy();
  });

  test("holds the buying controls (T8)", () => {
    view(product());

    expect(within(column()).getAllByRole("button", { name: "Adicionar ao carrinho" }).length).toBeGreaterThan(0);
  });

  test("lists the key features", () => {
    view(product());

    const heading = within(column()).getByRole("heading", { level: 2, name: "Características principais" });
    expect(heading).toBeTruthy();
    expect(within(column()).getAllByRole("listitem").map((item) => item.textContent)).toEqual([
      "Montagem sem furos",
      "Aço inox",
    ]);
  });

  test("leaves out the key features when there are none", () => {
    view(product({ highlights: [] }));

    expect(screen.queryByRole("heading", { name: "Características principais" })).toBeNull();
  });

  test("marks an example product, and only an example", () => {
    const { unmount } = view(product({ isExample: true }));
    expect(within(column()).getByText("Exemplo")).toBeTruthy();
    unmount();

    view(product());
    expect(screen.queryByText("Exemplo")).toBeNull();
  });
});

describe("ProductView, the details", () => {
  test("shows the description under its heading", () => {
    view(product());

    expect(screen.getByRole("heading", { level: 2, name: "Descrição" })).toBeTruthy();
    expect(screen.getByText("Um cabide com 3 ganchos.")).toBeTruthy();
  });

  test("shows the specifications as a table named by its heading", () => {
    view(product({ specifications: [{ label: "Peso", value: "1,2 kg" }, { label: "Material", value: "Aço" }] }));

    const table = screen.getByRole("table", { name: "Especificações" });
    expect(within(table).getAllByRole("rowheader").map((cell) => cell.textContent)).toEqual(["Peso", "Material"]);
    expect(within(table).getAllByRole("cell").map((cell) => cell.textContent)).toEqual(["1,2 kg", "Aço"]);
  });

  test("leaves out each block without content", () => {
    view(product({ description: [], specifications: [] }));

    expect(screen.queryByRole("heading", { name: "Descrição" })).toBeNull();
    expect(screen.queryByRole("table")).toBeNull();
  });

  test("the headings go from the title down, without a gap", () => {
    const { container } = view(product());

    const levels = [...container.querySelectorAll("h1, h2, h3, h4, h5, h6")].map((heading) =>
      Number(heading.tagName[1]),
    );
    expect(levels[0]).toBe(1);
    levels.slice(1).forEach((level, index) => expect(level - levels[index]!).toBeLessThanOrEqual(1));
  });
});

// "Outra viatura" (T10).
describe("ProductView, a product made to measure", () => {
  test("offers the quote email for a vehicle not made yet", async () => {
    view(
      product({
        madeToMeasure: true,
        options: [{ name: "Viatura", values: ["Renault Trafic"] }],
        variants: [variant({ selectedOptions: [{ name: "Viatura", value: "Renault Trafic" }] })],
      }),
    );

    await userEvent.click(screen.getByRole("radio", { name: "Outra viatura" }));

    expect(screen.getByRole("button", { name: "Preparar email" })).toBeTruthy();
    expect(screen.getByRole("textbox", { name: /Marca/ })).toBeTruthy();
  });

  test("a product not made to measure has no quote", () => {
    view(product());

    expect(screen.queryByRole("radio", { name: "Outra viatura" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Preparar email" })).toBeNull();
  });
});
