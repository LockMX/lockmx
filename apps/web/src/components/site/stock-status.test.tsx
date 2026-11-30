import { render, screen } from "@testing-library/react";
import { describe, expect, test } from "vitest";
import { StockStatus, type StockStatusLabels } from "@/components/site/stock-status";

const labels: StockStatusLabels = {
  "in-stock": { title: "Pronto a enviar", line: "Em stock" },
  "on-order": { title: "Sem stock de momento", line: "Disponível para envio brevemente" },
  unavailable: { title: "Sem stock previsto", line: "Não está à venda de momento" },
};

describe("StockStatus", () => {
  test.each(["in-stock", "on-order", "unavailable"] as const)("says the %s state in words", (state) => {
    const { container } = render(<StockStatus state={state} labels={labels} />);

    expect(screen.getByText(labels[state].title)).toBeTruthy();
    expect(screen.getByText(labels[state].line)).toBeTruthy();
    expect(container.firstElementChild?.getAttribute("data-stock")).toBe(state);
  });

  // The colour repeats what the words say, so the dot is not read out.
  test("the dot is decoration", () => {
    const { container } = render(<StockStatus state="in-stock" labels={labels} />);

    expect(container.querySelector("[data-stock-dot]")?.getAttribute("aria-hidden")).toBe("true");
  });

  test.each([
    ["in-stock", "border-status-success"],
    ["on-order", "border-status-warning"],
    ["unavailable", "border-status-danger"],
  ] as const)("the %s state has its colour on the side bar", (state, border) => {
    const { container } = render(<StockStatus state={state} labels={labels} />);

    expect(container.firstElementChild?.className.split(" ")).toContain(border);
  });
});
