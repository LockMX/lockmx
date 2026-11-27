import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { ProductPanel } from "@/components/site/product-panel";

const back = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ back }) }));

const morph = vi.hoisted(() => ({ on: false }));
vi.mock("@/components/site/photo-morph", () => ({ usePhotoMorph: () => morph.on }));

function renderPanel() {
  const view = render(
    <ProductPanel title="Pneu traseiro" closeLabel="Fechar">
      <p>Conteúdo</p>
    </ProductPanel>,
  );
  return { ...view, panel: screen.getByRole("dialog", { name: "Pneu traseiro" }) as HTMLDialogElement };
}

beforeEach(() => {
  back.mockReset();
  morph.on = false;
});

afterEach(() => {
  document.body.innerHTML = "";
});

describe("ProductPanel", () => {
  test("is an open modal dialog named by the product, with its content", () => {
    const { panel } = renderPanel();

    expect(panel.open).toBe(true);
    expect(screen.getByText("Conteúdo")).toBeTruthy();
  });

  test("the close button goes back to the page it opened over", async () => {
    renderPanel();

    await userEvent.click(screen.getByRole("button", { name: "Fechar" }));

    expect(back).toHaveBeenCalledOnce();
  });

  // The browser would close the dialog by itself: the history closes it.
  test("Escape goes back to the page it opened over, and does not close the dialog itself", () => {
    const { panel } = renderPanel();
    const escape = new Event("cancel", { cancelable: true });

    fireEvent(panel, escape);

    expect(back).toHaveBeenCalledOnce();
    expect(escape.defaultPrevented).toBe(true);
  });

  test("a click on the backdrop goes back", () => {
    const { panel } = renderPanel();

    fireEvent.pointerDown(panel);
    fireEvent.click(panel);

    expect(back).toHaveBeenCalledOnce();
  });

  // Selecting text in the panel and letting go over the backdrop is not a click on it.
  test("a click that starts in the panel does not go back", () => {
    const { panel } = renderPanel();

    fireEvent.pointerDown(screen.getByText("Conteúdo"));
    fireEvent.click(panel);
    fireEvent.click(screen.getByText("Conteúdo"));

    expect(back).not.toHaveBeenCalled();
  });

  test("gives the focus back to what opened it when it goes away", () => {
    const opener = document.createElement("a");
    opener.href = "/pt/products/pneu";
    document.body.append(opener);
    opener.focus();

    const { unmount } = renderPanel();
    unmount();

    expect(document.activeElement).toBe(opener);
  });

  // Where the photo morphs, the morph is the entrance; elsewhere the panel
  // rises in (globals.css, `panel-rise`).
  test("rises in only where the photo does not morph", () => {
    const { panel, unmount } = renderPanel();
    expect(panel.hasAttribute("data-rise")).toBe(true);
    unmount();

    morph.on = true;
    const { panel: morphing } = renderPanel();
    expect(morphing.hasAttribute("data-rise")).toBe(false);
  });
});
