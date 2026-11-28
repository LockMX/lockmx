import type { MetadataRoute } from "next";
import { buildSitemap, publicPaths } from "@/lib/site/public-paths";
import { shopSitemapPaths } from "@/server/shop/sitemap-entries";
import { getSiteUrl } from "@/server/site/site-url";

// The pages of the site, and those of the shop read from the store (spec 007,
// T11). The store's reads are cached as every page read is (`client.ts`), so
// the sitemap follows the catalogue within minutes.
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  return buildSitemap(getSiteUrl(), [...publicPaths, ...(await shopSitemapPaths())]);
}
