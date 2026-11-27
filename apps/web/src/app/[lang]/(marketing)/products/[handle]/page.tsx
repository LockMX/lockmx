// Source: 01-app/03-api-reference/03-file-conventions/dynamic-routes.md
// (bundled Next.js docs): `params` is a promise.
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ProductView } from "@/components/site/product-view";
import { htmlLang } from "@/lib/i18n/config";
import { getCurrentLocale } from "@/server/i18n/current-locale";
import { getMessages } from "@/server/i18n/messages";
import { getProduct, productRouteMetadata } from "@/server/shop/product-page";

type ProductPageProps = {
  params: Promise<{ handle: string }>;
};

export async function generateMetadata({ params }: ProductPageProps): Promise<Metadata> {
  const { handle } = await params;
  return productRouteMetadata(await getCurrentLocale(), handle);
}

// The page of one product (spec 007), reached by a shared link or a reload; a
// click in the site opens the same product in the panel (`@modal`). A handle
// the shop does not have is not found.
export default async function ProductPage({ params }: ProductPageProps) {
  const { handle } = await params;
  const locale = await getCurrentLocale();
  const product = await getProduct(locale, handle);
  if (!product) notFound();
  const { shop } = await getMessages(locale);

  return (
    <ProductView
      product={product}
      priceLocale={htmlLang[locale]}
      labels={{
        ...shop.productPage,
        example: shop.featured.example,
        compareAt: shop.product.compareAt,
        current: shop.product.current,
      }}
    />
  );
}
