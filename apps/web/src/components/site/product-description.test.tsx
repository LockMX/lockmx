import { render, screen } from "@testing-library/react";
import { describe, expect, test } from "vitest";
import { ProductDescription } from "@/components/site/product-description";

describe("ProductDescription", () => {
  test("shows each paragraph with its bold and italic text", () => {
    const { container } = render(
      <ProductDescription
        blocks={[
          {
            kind: "paragraph",
            content: [
              { kind: "text", text: "Um " },
              { kind: "text", text: "cabide", bold: true },
              { kind: "text", text: " modular", italic: true },
            ],
          },
          { kind: "paragraph", content: [{ kind: "text", text: "Segundo" }] },
        ]}
      />,
    );

    const paragraphs = container.querySelectorAll("p");
    expect(paragraphs).toHaveLength(2);
    expect(paragraphs[0]?.textContent).toBe("Um cabide modular");
    expect(container.querySelector("strong")?.textContent).toBe("cabide");
    expect(container.querySelector("em")?.textContent).toBe(" modular");
  });

  test("keeps a line break", () => {
    const { container } = render(
      <ProductDescription
        blocks={[
          {
            kind: "paragraph",
            content: [{ kind: "text", text: "Um" }, { kind: "break" }, { kind: "text", text: "Dois" }],
          },
        ]}
      />,
    );

    expect(container.querySelector("p br")).not.toBeNull();
  });

  // The details are an h2 of the page: a heading of the merchant is below it.
  test("shows a heading of the merchant as a third-level heading", () => {
    render(<ProductDescription blocks={[{ kind: "heading", content: [{ kind: "text", text: "Montagem" }] }]} />);

    expect(screen.getByRole("heading", { level: 3, name: "Montagem" })).toBeTruthy();
  });

  test("shows lists, ordered or not", () => {
    render(
      <ProductDescription
        blocks={[
          { kind: "list", ordered: false, items: [[{ kind: "text", text: "Aço" }], [{ kind: "text", text: "Leve" }]] },
          { kind: "list", ordered: true, items: [[{ kind: "text", text: "Um" }]] },
        ]}
      />,
    );

    const lists = screen.getAllByRole("list");
    expect(lists.map((list) => list.tagName)).toEqual(["UL", "OL"]);
    expect(screen.getAllByRole("listitem").map((item) => item.textContent)).toEqual(["Aço", "Leve", "Um"]);
  });
});
