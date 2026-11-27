import { beforeEach, describe, expect, test, vi } from "vitest";
import type { ProductDetail } from "@/lib/shop/product";
import { getShopifyConfig, type ShopifyConfig } from "@/server/shopify/config";
import { readProduct } from "@/server/shopify/product";
import { getProduct } from "@/server/shop/product-page";

// The page asks for a product without knowing where it comes from: the store
// once it is connected, the example data until then (spec 005, decision 5).

vi.mock("@/server/shopify/config", () => ({ getShopifyConfig: vi.fn() }));
vi.mock("@/server/shopify/product", () => ({ readProduct: vi.fn() }));

const config: ShopifyConfig = {
  storeDomain: "lockmx.myshopify.com",
  privateToken: "shpat_secret_value_123",
  apiVersion: "2026-10",
};

beforeEach(() => {
  vi.mocked(getShopifyConfig).mockReset();
  vi.mocked(readProduct).mockReset();
});

describe("without the store", () => {
  beforeEach(() => {
    vi.mocked(getShopifyConfig).mockReturnValue(null);
  });

  test.each([
    ["pt", "Pneu traseiro de exemplo"],
    ["en", "Example rear tyre"],
  ] as const)("%s: gives the example product, in the language of the page", async (locale, title) => {
    const product = await getProduct(locale, "example-rear-tyre");

    expect(product).toMatchObject({ title, isExample: true });
    expect(readProduct).not.toHaveBeenCalled();
  });

  test("gives null for a handle the examples do not have", async () => {
    expect(await getProduct("pt", "no-such-product")).toBeNull();
  });
});

describe("with the store connected", () => {
  beforeEach(() => {
    vi.mocked(getShopifyConfig).mockReturnValue(config);
  });

  test("gives the store's product", async () => {
    const product = { handle: "cabide", isExample: false } as ProductDetail;
    vi.mocked(readProduct).mockResolvedValue(product);

    expect(await getProduct("en", "cabide")).toBe(product);
    expect(readProduct).toHaveBeenCalledWith(config, "en", "cabide");
  });

  test("gives null, never an example, when the store has no such product or fails", async () => {
    vi.mocked(readProduct).mockResolvedValue(null);

    expect(await getProduct("pt", "example-rear-tyre")).toBeNull();
  });
});
