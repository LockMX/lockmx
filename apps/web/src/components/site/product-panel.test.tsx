import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, test, vi } from "vitest";
import { ProductPanel } from "@/components/site/product-panel";

const back = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ back }) }));

function renderPanel() {
  render(
    <ProductPanel title="Pneu traseiro" closeLabel="Fechar">
      <p>Conteúdo</p>
    </ProductPanel>,
  );
  return screen.getByRole("dialog", { name: "Pneu traseiro" });
}

beforeEach(() => {
  back.mockReset();
});

describe("ProductPanel", () => {
  test("is an open modal dialog named by the product, with its content", () => {
    const panel = renderPanel();

    expect((panel as HTMLDialogElement).open).toBe(true);
    expect(screen.getByText("Conteúdo")).toBeDefined();
  });

  test("the close button goes back to the page it opened over", async () => {
    renderPanel();

    await userEvent.click(screen.getByRole("button", { name: "Fechar" }));

    expect(back).toHaveBeenCalledOnce();
  });

  test("Escape goes back to the page it opened over", () => {
    const panel = renderPanel();

    fireEvent(panel, new Event("cancel", { cancelable: true }));

    expect(back).toHaveBeenCalledOnce();
  });
});
