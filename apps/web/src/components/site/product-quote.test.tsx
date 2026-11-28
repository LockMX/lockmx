import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { openEmail } from "@/components/site/open-email";
import { ProductQuote } from "@/components/site/product-quote";

const labels = {
  intro: "Diz-nos a tua viatura e preparamos um orçamento.",
  make: "Marca",
  model: "Modelo",
  year: "Ano",
  notes: "Notas",
  required: "Obrigatório",
  missing: "Falta preencher: {fields}",
  prepare: "Preparar email",
  prepared: "O teu email está pronto:",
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
};

vi.mock("@/components/site/open-email", () => ({ openEmail: vi.fn() }));

beforeEach(() => {
  vi.mocked(openEmail).mockReset();
});

afterEach(() => {
  vi.unstubAllGlobals();
});

const opened = () => vi.mocked(openEmail).mock.calls[0]?.[0] ?? "";

function view() {
  return render(<ProductQuote to="crew@lockmx.com" product={{ title: "Suporte para botas", sku: "LMX-BOT-1" }} labels={labels} />);
}

describe("ProductQuote", () => {
  test("says what is missing, and prepares nothing, without make and model", async () => {
    view();

    await userEvent.click(screen.getByRole("button", { name: "Preparar email" }));

    expect(screen.getByRole("alert").textContent).toBe("Falta preencher: Marca, Modelo");
    expect(openEmail).not.toHaveBeenCalled();
  });

  test("opens the email with the answers, and shows its text to copy", async () => {
    view();

    await userEvent.type(screen.getByRole("textbox", { name: /Marca/ }), "Renault");
    await userEvent.type(screen.getByRole("textbox", { name: /Modelo/ }), "Trafic");
    await userEvent.type(screen.getByRole("textbox", { name: /Ano/ }), "2021");
    await userEvent.click(screen.getByRole("button", { name: "Preparar email" }));

    expect(opened().startsWith("mailto:crew@lockmx.com?subject=")).toBe(true);
    expect(new URL(opened()).searchParams.get("body")).toContain("Modelo: Trafic");
    expect(screen.getByText("Pedido de orçamento: Suporte para botas")).toBeTruthy();
    expect(screen.queryByRole("alert")).toBeNull();
  });

  test("copies the text of the email", async () => {
    const writeText = vi.fn(async () => {});
    vi.stubGlobal("navigator", { ...navigator, clipboard: { writeText } });
    view();
    await userEvent.type(screen.getByRole("textbox", { name: /Marca/ }), "Ford");
    await userEvent.type(screen.getByRole("textbox", { name: /Modelo/ }), "Transit");
    await userEvent.click(screen.getByRole("button", { name: "Preparar email" }));

    await userEvent.click(screen.getByRole("button", { name: "Copiar texto" }));

    expect(writeText).toHaveBeenCalledWith(expect.stringContaining("Marca: Ford"));
    expect(await screen.findByRole("button", { name: "Copiado" })).toBeTruthy();
  });
});
