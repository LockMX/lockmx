// Source: 01-app/03-api-reference/03-file-conventions/dynamic-routes.md
// (bundled Next.js docs): `params` is a promise.
import { notFound } from "next/navigation";
import { Section } from "@/components/site/sections/section";
import { getCurrentLocale } from "@/server/i18n/current-locale";
import { findShopProduct } from "@/server/shop/shop-listing";

type ProductPageProps = {
  params: Promise<{ handle: string }>;
};

// The page of one product (spec 007), reached by a shared link or a reload; a
// click in the site opens the same product in the panel (`@modal`). A handle
// the shop does not have is not found.
export default async function ProductPage({ params }: ProductPageProps) {
  const { handle } = await params;
  const product = await findShopProduct(await getCurrentLocale(), handle);
  if (!product) notFound();

  return <Section id="product" level={1} eyebrow={product.productType} title={product.title} />;
}
