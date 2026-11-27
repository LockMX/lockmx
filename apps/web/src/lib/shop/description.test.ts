import { describe, expect, test } from "vitest";
import { descriptionText } from "@/lib/shop/description";

describe("descriptionText", () => {
  test("joins the text of every block, without its formatting", () => {
    expect(
      descriptionText([
        { kind: "heading", content: [{ kind: "text", text: "Montagem" }] },
        {
          kind: "paragraph",
          content: [
            { kind: "text", text: "Um " },
            { kind: "text", text: "cabide", bold: true },
            { kind: "break" },
            { kind: "text", text: "modular." },
          ],
        },
        { kind: "list", ordered: false, items: [[{ kind: "text", text: "Aço" }], [{ kind: "text", text: "Leve" }]] },
      ]),
    ).toBe("Montagem Um cabide modular. Aço Leve");
  });

  test("is empty for an empty description", () => {
    expect(descriptionText([])).toBe("");
  });
});
