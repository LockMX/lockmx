import { describe, expect, test, vi } from "vitest";
import { shopSitemapPaths } from "@/server/shop/sitemap-entries";

const config = { storeDomain: "lockmx.myshopify.com", privateToken: "shpat_x", apiVersion: "2026-10" };

function reads(sections: { handle: string }[] | null, products: { handle: string }[] | null) {
  return { sections: vi.fn(async () => sections), products: vi.fn(async () => products) };
}

describe("shopSitemapPaths", () => {
  test("with the store: the shop, its sections and every product", async () => {
    const paths = await shopSitemapPaths(config, reads([{ handle: "pneus" }], [{ handle: "pit-station" }, { handle: "suporte botas" }]));

    expect(paths).toEqual(["/shop", "/shop/pneus", "/products/pit-station", "/products/suporte%20botas"]);
  });

  test("without the store: none, so example data never enters the sitemap", async () => {
    const store = reads([{ handle: "pneus" }], [{ handle: "x" }]);

    expect(await shopSitemapPaths(null, store)).toEqual([]);
    expect(store.sections).not.toHaveBeenCalled();
  });

  test("a read that fails leaves only its own part out", async () => {
    expect(await shopSitemapPaths(config, reads(null, [{ handle: "pit-station" }]))).toEqual([
      "/shop",
      "/products/pit-station",
    ]);
    expect(await shopSitemapPaths(config, reads([{ handle: "pneus" }], null))).toEqual(["/shop", "/shop/pneus"]);
  });
});
