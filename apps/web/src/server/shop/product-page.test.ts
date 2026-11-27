import { beforeEach, describe, expect, test, vi } from "vitest";
import type { ProductDetail } from "@/lib/shop/product";
import { getShopifyConfig, type ShopifyConfig } from "@/server/shopify/config";
import { readProduct } from "@/server/shopify/product";
import { getProduct, paymentNames, productMetadata } from "@/server/shop/product-page";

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

describe("productMetadata", () => {
  const detail = {
    handle: "cabide",
    title: "Cabide modular",
    seo: {},
    description: [{ kind: "paragraph", content: [{ kind: "text", text: "Um cabide com 3 ganchos." }] }],
  } as unknown as ProductDetail;

  test("is named after the product, with its address in both languages", () => {
    expect(productMetadata("pt", detail, "A loja")).toEqual({
      title: "Cabide modular",
      description: "Um cabide com 3 ganchos.",
      alternates: {
        canonical: "/pt/products/cabide",
        languages: { "pt-PT": "/pt/products/cabide", en: "/en/products/cabide", "x-default": "/pt/products/cabide" },
      },
    });
  });

  test("takes the SEO title and description of the store first", () => {
    const metadata = productMetadata("en", { ...detail, seo: { title: "Cabide LockMX", description: "Três ganchos." } }, "");

    expect(metadata).toMatchObject({ title: "Cabide LockMX", description: "Três ganchos." });
  });

  test("shortens a long description at a word, to the length search engines show", () => {
    const words = Array.from({ length: 60 }, (_, index) => `palavra${index}`).join(" ");
    const description = productMetadata(
      "pt",
      { ...detail, description: [{ kind: "paragraph", content: [{ kind: "text", text: words }] }] },
      "",
    ).description as string;

    expect(description.length).toBeLessThanOrEqual(160);
    expect(description.endsWith("…")).toBe(true);
    expect(words.startsWith(description.slice(0, -1))).toBe(true);
    expect(words[description.length - 1]).toBe(" ");
  });

  test("falls back to the site's description when the product has none", () => {
    expect(productMetadata("pt", { ...detail, description: [] }, "A loja").description).toBe("A loja");
  });
});

// The payment row of the buying column (T8, open point 3).
describe("paymentNames", () => {
  const names = { VISA: "Visa", MASTERCARD: "Mastercard", APPLE_PAY: "Apple Pay" } as never;

  test("names the store's cards and wallets, leaving out a code the dictionaries do not name", async () => {
    vi.mocked(getShopifyConfig).mockReturnValue(config);
    const read = vi.fn(async () => ["VISA", "SOMETHING_NEW", "APPLE_PAY"]);

    expect(await paymentNames(names, read)).toEqual(["Visa", "Apple Pay"]);
    expect(read).toHaveBeenCalledWith(config);
  });

  test("gives none without the store, or when the read fails: no list is written by hand", async () => {
    vi.mocked(getShopifyConfig).mockReturnValue(null);
    expect(await paymentNames(names, vi.fn())).toBeUndefined();

    vi.mocked(getShopifyConfig).mockReturnValue(config);
    expect(await paymentNames(names, vi.fn(async () => null))).toBeUndefined();
  });
});
