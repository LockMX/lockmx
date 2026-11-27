// Source: 01-app/03-api-reference/04-functions/generate-metadata.md (bundled
// Next.js docs), `robots`: a cart is not a page for search results. Reading
// the cookie makes this page dynamic, as it must be: the cart is the visitor's.
import type { Metadata } from "next";
import { CartView } from "@/components/site/cart-view";
import { Section } from "@/components/site/sections/section";
import { htmlLang } from "@/lib/i18n/config";
import { cartPath, localizedPath, shopPath } from "@/lib/site/public-paths";
import { getCurrentLocale } from "@/server/i18n/current-locale";
import { getMessages } from "@/server/i18n/messages";
import { readCurrentCart } from "@/server/shop/current-cart";
import { buildPageMetadata } from "@/server/site/page-metadata";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getCurrentLocale();
  const { metadata, shop } = await getMessages(locale);

  return {
    ...buildPageMetadata({
      locale,
      path: cartPath,
      title: shop.cart.title,
      description: metadata.description,
    }),
    robots: { index: false },
  };
}

// The cart (spec 007, T9): its lines, prices and totals come from Shopify, or
// from the example catalogue without the store, never from the browser.
export default async function Cart() {
  const locale = await getCurrentLocale();
  const { shop } = await getMessages(locale);
  const current = await readCurrentCart(locale);

  return (
    <Section id="cart" level={1} eyebrow={shop.home.title} title={shop.cart.title}>
      {!current.ok && (
        <p role="alert" className="text-sm font-semibold text-status-danger">
          {shop.cart.failures[current.failure]}
        </p>
      )}
      <CartView
        cart={current.ok ? current.cart : null}
        locale={locale}
        priceLocale={htmlLang[locale]}
        shopHref={localizedPath(locale, shopPath)}
        labels={{ ...shop.cart, example: shop.featured.example }}
      />
    </Section>
  );
}
