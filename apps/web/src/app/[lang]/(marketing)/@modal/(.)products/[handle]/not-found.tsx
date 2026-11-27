// Source: 01-app/03-api-reference/03-file-conventions/not-found.md (bundled
// Next.js docs): `not-found.js` renders in place of the page of its own
// segment. Without it, the `notFound()` of the panel passes the not-found page
// of the group, which holds only the page beside the slot, and Next.js shows
// its bare 404 in place of the whole site.
import { ProductPanel } from "@/components/site/product-panel";
import { ButtonLink } from "@/components/ui";
import { getCurrentLocale } from "@/server/i18n/current-locale";
import { getMessages } from "@/server/i18n/messages";

// A product the shop does not have, clicked in the site: said in the panel.
export default async function ProductPanelNotFound() {
  const locale = await getCurrentLocale();
  const { notFound, shop } = await getMessages(locale);

  return (
    <ProductPanel title={notFound.title} closeLabel={shop.panel.close}>
      <div className="flex flex-col items-start gap-6">
        <p className="text-md leading-body text-text-body">{notFound.message}</p>
        <ButtonLink href={`/${locale}`}>{notFound.home}</ButtonLink>
      </div>
    </ProductPanel>
  );
}
