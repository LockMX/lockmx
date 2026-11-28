import { describe, expect, test } from "vitest";
import { quoteEmail } from "@/lib/shop/quote-email";

const labels = {
  subject: "Pedido de orçamento: {product}",
  product: "Produto",
  sku: "Ref.",
  make: "Marca",
  model: "Modelo",
  year: "Ano",
  notes: "Notas",
};

const product = { title: "Suporte para botas", sku: "LMX-BOT-1" };

describe("quoteEmail", () => {
  test("carries the product, its reference and the answers, in the subject and the body", () => {
    const email = quoteEmail("crew@lockmx.com", product, { make: "Renault", model: "Trafic", year: "2021", notes: "Com prateleira" }, labels);

    expect(email.subject).toBe("Pedido de orçamento: Suporte para botas");
    expect(email.body).toBe(
      ["Produto: Suporte para botas", "Ref.: LMX-BOT-1", "Marca: Renault", "Modelo: Trafic", "Ano: 2021", "Notas: Com prateleira"].join("\n"),
    );
  });

  test("leaves out an answer left empty, and a product with no reference", () => {
    const email = quoteEmail("crew@lockmx.com", { title: "Suporte" }, { make: "Ford", model: "Transit", year: " ", notes: "" }, labels);

    expect(email.body).toBe("Produto: Suporte\nMarca: Ford\nModelo: Transit");
  });

  test("encodes the subject and the body in the address, line breaks as CRLF", () => {
    const email = quoteEmail("crew@lockmx.com", product, { make: "Mercedes & Benz?", model: "Sprinter=2", notes: "linha 1\nlinha 2" }, labels);

    expect(email.href.startsWith("mailto:crew@lockmx.com?subject=")).toBe(true);
    const url = new URL(email.href);
    expect(url.searchParams.get("subject")).toBe("Pedido de orçamento: Suporte para botas");
    expect(url.searchParams.get("body")).toContain("Marca: Mercedes & Benz?\r\n");
    expect(url.searchParams.get("body")).toContain("Notas: linha 1\r\nlinha 2");
    expect(email.href).not.toMatch(/[ \n&]Benz/);
  });

  test("carries only what the visitor typed, with nothing added", () => {
    const email = quoteEmail("crew@lockmx.com", product, { make: "Iveco", model: "Daily" }, labels);

    expect(email.body.split("\n")).toHaveLength(4);
  });
});
