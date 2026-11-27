// Sources (bundled Next.js docs): 01-app/03-api-reference/03-file-conventions/intercepting-routes.md
// and parallel-routes.md, "Modals". A click on a product opens its page in this
// slot, over the page it was clicked on; a shared link or a reload shows the
// full page (`products/[handle]`). `(.)` matches by route segments, and neither
// the `(marketing)` group nor the `@modal` slot is one: the product page is on
// the same level as this slot.
import { notFound } from "next/navigation";
import { productPhotoTransitionName } from "@/components/site/product-photo-transition";
import { ProductPanel } from "@/components/site/product-panel";
import { ProductView } from "@/components/site/product-view";
import { htmlLang } from "@/lib/i18n/config";
import { getCurrentLocale } from "@/server/i18n/current-locale";
import { getMessages } from "@/server/i18n/messages";
import { getProduct, productViewLabels } from "@/server/shop/product-page";

type ProductPanelPageProps = {
  params: Promise<{ handle: string }>;
};

export default async function ProductPanelPage({ params }: ProductPanelPageProps) {
  const { handle } = await params;
  const locale = await getCurrentLocale();
  const product = await getProduct(locale, handle);
  if (!product) notFound();
  const { shop } = await getMessages(locale);

  return (
    <ProductPanel title={product.title} closeLabel={shop.panel.close}>
      <ProductView
        product={product}
        priceLocale={htmlLang[locale]}
        labels={productViewLabels(shop)}
        photoTransitionName={productPhotoTransitionName(product.handle)}
      />
    </ProductPanel>
  );
}
