import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import type { FetchFunction } from "@/server/shopify/client";
import type { ShopifyConfig } from "@/server/shopify/config";
import {
  METAFIELDS,
  readProduct,
  type ShopifyMetafield,
  type ShopifyProductDetail,
  type ShopifyVariant,
} from "@/server/shopify/product";

const config: ShopifyConfig = {
  storeDomain: "lockmx.myshopify.com",
  privateToken: "shpat_secret_value_123",
  apiVersion: "2026-10",
};

const eur = (amount: string) => ({ amount, currencyCode: "EUR" });

function variant(overrides: Partial<ShopifyVariant> = {}): ShopifyVariant {
  return {
    id: "gid://shopify/ProductVariant/1",
    title: "Default Title",
    sku: null,
    selectedOptions: [{ name: "Title", value: "Default Title" }],
    price: eur("65.99"),
    compareAtPrice: null,
    availableForSale: true,
    currentlyNotInStock: false,
    ...overrides,
  };
}

// The shape the store answered with on 2026-11-27 (T2 notes): a product with
// no choices, no SEO fields and none of the metafields.
function product(overrides: Partial<ShopifyProductDetail> = {}): ShopifyProductDetail {
  return {
    id: "gid://shopify/Product/11501821985110",
    handle: "cabide-modular-lockmx-3-ganchos",
    title: "Cabide Modular LockMX – 3 Ganchos",
    productType: "Suporte",
    availableForSale: true,
    featuredImage: { url: "https://cdn.shopify.com/s/files/1/hanger.jpg", altText: null, width: 2560, height: 1707 },
    priceRange: { minVariantPrice: eur("65.99"), maxVariantPrice: eur("65.99") },
    compareAtPriceRange: { minVariantPrice: eur("0.0"), maxVariantPrice: eur("0.0") },
    descriptionHtml: "<p>Um cabide modular com <strong>3 ganchos</strong>.</p>",
    images: {
      nodes: [
        { url: "https://cdn.shopify.com/s/files/1/hanger.jpg", altText: null, width: 2560, height: 1707 },
        { url: "https://cdn.shopify.com/s/files/1/hanger-side.jpg", altText: "De lado", width: null, height: null },
      ],
    },
    options: [{ name: "Title", optionValues: [{ name: "Default Title" }] }],
    variants: { nodes: [variant()] },
    seo: { title: null, description: null },
    metafields: [null, null, null],
    ...overrides,
  };
}

function metafield(key: string, value: string): ShopifyMetafield {
  return { namespace: "lockmx", key, value };
}

function answering(data: unknown): FetchFunction {
  return vi.fn(async () => Response.json({ data }, { headers: { "X-Shopify-API-Version": "2026-10" } }));
}

function sentBody(fetchDouble: FetchFunction) {
  const [, init] = vi.mocked(fetchDouble).mock.calls[0]!;
  return JSON.parse(String(init?.body)) as { query: string; variables: Record<string, unknown> };
}

async function read(shopifyProduct: ShopifyProductDetail | null) {
  return readProduct(config, "pt", "cabide-modular-lockmx-3-ganchos", answering({ product: shopifyProduct }));
}

beforeEach(() => {
  vi.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("readProduct", () => {
  test("asks for the product by handle, in the language of the page", async () => {
    const fetchDouble = answering({ product: product() });

    await readProduct(config, "en", "cabide-modular-lockmx-3-ganchos", fetchDouble);

    const body = sentBody(fetchDouble);
    expect(body.query).toContain("product(handle: $handle)");
    expect(body.query).toContain("@inContext(language: $language, country: $country)");
    expect(body.variables).toMatchObject({
      handle: "cabide-modular-lockmx-3-ganchos",
      language: "EN",
      country: "PT",
    });
  });

  test("asks in European Portuguese for the Portuguese site", async () => {
    const fetchDouble = answering({ product: product() });

    await readProduct(config, "pt", "cabide-modular-lockmx-3-ganchos", fetchDouble);

    expect(sentBody(fetchDouble).variables.language).toBe("PT_PT");
  });

  test("asks for the three metafields of decisions 12 to 14 by identifier", async () => {
    const fetchDouble = answering({ product: product() });

    await readProduct(config, "pt", "cabide-modular-lockmx-3-ganchos", fetchDouble);

    expect(sentBody(fetchDouble).variables.metafields).toEqual(METAFIELDS);
    expect(METAFIELDS).toEqual([
      { namespace: "lockmx", key: "made_to_measure" },
      { namespace: "lockmx", key: "highlights" },
      { namespace: "lockmx", key: "specifications" },
    ]);
  });

  test("maps a product as the store returns it", async () => {
    expect(await read(product())).toEqual({
      id: "gid://shopify/Product/11501821985110",
      handle: "cabide-modular-lockmx-3-ganchos",
      title: "Cabide Modular LockMX – 3 Ganchos",
      productType: "Suporte",
      image: { url: "https://cdn.shopify.com/s/files/1/hanger.jpg", width: 2560, height: 1707 },
      price: { amountCents: 6599, currencyCode: "EUR" },
      priceVaries: false,
      availableForSale: true,
      isExample: false,
      images: [
        { url: "https://cdn.shopify.com/s/files/1/hanger.jpg", width: 2560, height: 1707 },
        { url: "https://cdn.shopify.com/s/files/1/hanger-side.jpg", altText: "De lado" },
      ],
      description: [
        {
          kind: "paragraph",
          content: [
            { kind: "text", text: "Um cabide modular com " },
            { kind: "text", text: "3 ganchos", bold: true },
            { kind: "text", text: "." },
          ],
        },
      ],
      options: [{ name: "Title", values: ["Default Title"] }],
      variants: [
        {
          id: "gid://shopify/ProductVariant/1",
          title: "Default Title",
          selectedOptions: [{ name: "Title", value: "Default Title" }],
          price: { amountCents: 6599, currencyCode: "EUR" },
          availableForSale: true,
          currentlyNotInStock: false,
        },
      ],
      seo: {},
      madeToMeasure: false,
      highlights: [],
      specifications: [],
    });
  });

  test("keeps the SEO fields and the SKU when the store has them", async () => {
    const detail = await read(
      product({
        seo: { title: "Cabide LockMX", description: "Três ganchos." },
        variants: { nodes: [variant({ sku: "LMX-CAB-3" })] },
      }),
    );

    expect(detail?.seo).toEqual({ title: "Cabide LockMX", description: "Três ganchos." });
    expect(detail?.variants[0]?.sku).toBe("LMX-CAB-3");
  });

  test("maps each variant with its options and its own state", async () => {
    const detail = await read(
      product({
        priceRange: { minVariantPrice: eur("74.50"), maxVariantPrice: eur("79.90") },
        options: [{ name: "Medida", optionValues: [{ name: "90/100-21" }, { name: "80/100-21" }] }],
        variants: {
          nodes: [
            variant({
              id: "gid://shopify/ProductVariant/1",
              title: "90/100-21",
              selectedOptions: [{ name: "Medida", value: "90/100-21" }],
              price: eur("74.50"),
            }),
            variant({
              id: "gid://shopify/ProductVariant/2",
              title: "80/100-21",
              selectedOptions: [{ name: "Medida", value: "80/100-21" }],
              price: eur("79.90"),
              currentlyNotInStock: true,
            }),
          ],
        },
      }),
    );

    expect(detail?.options).toEqual([{ name: "Medida", values: ["90/100-21", "80/100-21"] }]);
    expect(detail?.priceVaries).toBe(true);
    expect(detail?.variants.map(({ id, price, currentlyNotInStock }) => ({ id, price, currentlyNotInStock }))).toEqual([
      { id: "gid://shopify/ProductVariant/1", price: { amountCents: 7450, currencyCode: "EUR" }, currentlyNotInStock: false },
      { id: "gid://shopify/ProductVariant/2", price: { amountCents: 7990, currencyCode: "EUR" }, currentlyNotInStock: true },
    ]);
  });

  test("keeps a variant's compare-at price only when it is greater than its price", async () => {
    const detail = await read(
      product({
        variants: {
          nodes: [
            variant({ id: "a", compareAtPrice: eur("79.99") }),
            variant({ id: "b", compareAtPrice: eur("65.99") }),
            variant({ id: "c", compareAtPrice: eur("0.0") }),
            variant({ id: "d", compareAtPrice: { amount: "99.00", currencyCode: "USD" } }),
          ],
        },
      }),
    );

    expect(detail?.variants.map((each) => each.compareAtPrice)).toEqual([
      { amountCents: 7999, currencyCode: "EUR" },
      undefined,
      undefined,
      undefined,
    ]);
  });

  test("leaves the product out when a variant's price cannot be read exactly", async () => {
    const broken = product({ variants: { nodes: [variant(), variant({ id: "b", price: eur("65.999") })] } });

    expect(await read(broken)).toBeNull();
  });

  test("leaves the product out when its price range cannot be read exactly", async () => {
    const broken = product({ priceRange: { minVariantPrice: eur("x"), maxVariantPrice: eur("x") } });

    expect(await read(broken)).toBeNull();
  });

  test("gives null for a handle the store does not have", async () => {
    expect(await read(null)).toBeNull();
  });

  test("gives null, and logs the kind of error only, when the store fails", async () => {
    const failing: FetchFunction = vi.fn(async () => new Response("down", { status: 503 }));

    expect(await readProduct(config, "pt", "cabide", failing)).toBeNull();
    expect(String(vi.mocked(console.error).mock.calls[0])).toMatch(/product.*http/);
    expect(JSON.stringify(vi.mocked(console.error).mock.calls)).not.toContain(config.privateToken);
  });
});

describe("readProduct, the metafields", () => {
  test("absent metafields give no flag and empty lists", async () => {
    const detail = await read(product({ metafields: [null, null, null] }));

    expect(detail).toMatchObject({ madeToMeasure: false, highlights: [], specifications: [] });
  });

  test("reads them by namespace and key, in any order", async () => {
    const detail = await read(
      product({
        metafields: [
          metafield("specifications", '["Peso: 1,2 kg","Material: alumínio"]'),
          null,
          metafield("made_to_measure", "true"),
          metafield("highlights", '["Montagem sem furos","Aço inox"]'),
        ],
      }),
    );

    expect(detail).toMatchObject({
      madeToMeasure: true,
      highlights: ["Montagem sem furos", "Aço inox"],
      specifications: [
        { label: "Peso", value: "1,2 kg" },
        { label: "Material", value: "alumínio" },
      ],
    });
  });

  test("ignores a metafield of another namespace", async () => {
    const detail = await read(
      product({ metafields: [{ namespace: "custom", key: "made_to_measure", value: "true" }, null, null] }),
    );

    expect(detail?.madeToMeasure).toBe(false);
  });

  test.each(["false", "TRUE", "1", ""])("a flag of %j is not made to measure", async (value) => {
    const detail = await read(product({ metafields: [metafield("made_to_measure", value), null, null] }));

    expect(detail?.madeToMeasure).toBe(false);
  });

  test.each([
    ["not JSON", "Montagem sem furos"],
    ["not a list", '"Montagem sem furos"'],
    ["a list of numbers", "[1, 2]"],
  ])("a list that is %s gives an empty list", async (_, value) => {
    const detail = await read(product({ metafields: [metafield("highlights", value), null, null] }));

    expect(detail?.highlights).toEqual([]);
  });

  test("leaves out blank lines and trims the others", async () => {
    const detail = await read(
      product({ metafields: [metafield("highlights", '["  Aço inox ", "", "   "]'), null, null] }),
    );

    expect(detail?.highlights).toEqual(["Aço inox"]);
  });

  // A line is split at its first colon, so a value may have its own.
  test("leaves out a specification line without a label and a value", async () => {
    const detail = await read(
      product({
        metafields: [
          metafield("specifications", '["Peso 1,2 kg", ": 1,2 kg", "Peso:", "Horário: 9:00 às 18:00"]'),
          null,
          null,
        ],
      }),
    );

    expect(detail?.specifications).toEqual([{ label: "Horário", value: "9:00 às 18:00" }]);
  });
});
