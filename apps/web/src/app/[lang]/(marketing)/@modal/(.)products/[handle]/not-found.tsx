// Source: 01-app/03-api-reference/03-file-conventions/not-found.md (bundled
// Next.js docs): `not-found.js` renders in place of the page of its own
// segment. Without it, the `notFound()` of the panel passes the not-found page
// of the group, which holds only the page beside the slot, and Next.js shows
// its bare 404 in place of the whole site.
import { NotFoundView } from "@/components/site/not-found-view";
import { ProductPanel } from "@/components/site/product-panel";
import { getCurrentLocale } from "@/server/i18n/current-locale";
import { getMessages } from "@/server/i18n/messages";

// A product the shop does not have, clicked in the site: said in the panel.
export default async function ProductPanelNotFound() {
  const locale = await getCurrentLocale();
  const { notFound, shop } = await getMessages(locale);

  return (
    <ProductPanel title={notFound.title} closeLabel={shop.panel.close}>
      <NotFoundView
        title={notFound.title}
        message={notFound.message}
        homeLabel={notFound.home}
        homeHref={`/${locale}`}
      />
    </ProductPanel>
  );
}
