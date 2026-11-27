import { render, screen } from "@testing-library/react";
import { describe, expect, test, vi } from "vitest";
import { OpenProductProvider, openProductHandle, useOpenProduct } from "@/components/site/open-product";

const slot = vi.hoisted(() => ({ segments: [] as string[] }));
vi.mock("next/navigation", () => ({
  useSelectedLayoutSegments: (name?: string) => (name === "modal" ? slot.segments : []),
}));

describe("openProductHandle", () => {
  test("is the handle of the product open in the panel", () => {
    expect(openProductHandle(["(__SLOT__)", "(.)products", "example-rear-tyre"])).toBe("example-rear-tyre");
  });

  test("is nothing while the slot is empty", () => {
    expect(openProductHandle([])).toBeUndefined();
    expect(openProductHandle(["(__SLOT__)", "contact"])).toBeUndefined();
  });
});

function Shown() {
  return <p>{useOpenProduct() ?? "none"}</p>;
}

describe("OpenProductProvider", () => {
  test("tells what is inside it which product is open", () => {
    slot.segments = ["(__SLOT__)", "(.)products", "example-rear-tyre"];

    render(
      <OpenProductProvider>
        <Shown />
      </OpenProductProvider>,
    );

    expect(screen.getByText("example-rear-tyre")).toBeTruthy();
  });

  test("tells nothing outside it", () => {
    render(<Shown />);

    expect(screen.getByText("none")).toBeTruthy();
  });
});
