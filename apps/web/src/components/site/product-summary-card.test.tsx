import { act, render, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { ProductSummaryCard } from "@/components/site/product-summary-card";
import type { ProductSummary } from "@/lib/shop/product";

const panel = vi.hoisted(() => ({ handle: undefined as string | undefined }));
vi.mock("@/components/site/open-product", () => ({ useOpenProduct: () => panel.handle }));

const CHROME = "Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";
const SAFARI = "Mozilla/5.0 AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Safari/605.1.15";

const product: ProductSummary = {
  id: "p1",
  handle: "example-rear-tyre",
  title: "Pneu traseiro",
  productType: "Pneus",
  price: { amountCents: 8990, currencyCode: "EUR" },
  priceVaries: false,
  availableForSale: true,
  isExample: false,
};

const labels = { example: "Exemplo", inStock: "Em stock", outOfStock: "Esgotado", compareAt: "Antes", current: "Agora" };

function card() {
  return render(
    <ProductSummaryCard
      product={product}
      priceLocale="pt-PT"
      href="/pt/products/example-rear-tyre"
      imageSizes="33vw"
      labels={labels}
    />,
  ).container;
}

// Lets the card settle (`useSettled`), with React's updates applied.
async function nextFrame() {
  await act(() => new Promise((resolve) => requestAnimationFrame(resolve)));
}

beforeEach(() => {
  panel.handle = undefined;
  vi.spyOn(navigator, "userAgent", "get").mockReturnValue(CHROME);
});

afterEach(() => {
  vi.restoreAllMocks();
});

// The photo morphs into the panel's first photo (spec 007, T4).
describe("ProductSummaryCard", () => {
  test("names its photo after the product once it is in place", async () => {
    const container = card();

    // A card that comes with a change of page must not pair with the card it replaces.
    expect(container.querySelector("[data-view-transition]")).toBeNull();
    await waitFor(() =>
      expect(container.querySelector('[data-view-transition="product-photo-example-rear-tyre"]')).not.toBeNull(),
    );
  });

  // One name at a time in the page: the panel's photo has it.
  test("gives the name up while its product is open in the panel", async () => {
    panel.handle = "example-rear-tyre";
    const container = card();

    await nextFrame();
    expect(container.querySelector("[data-view-transition]")).toBeNull();
  });

  test("has no name in the Safari engine, where the photo does not morph", async () => {
    vi.spyOn(navigator, "userAgent", "get").mockReturnValue(SAFARI);
    const container = card();

    await nextFrame();
    expect(container.querySelector("[data-view-transition]")).toBeNull();
  });
});
