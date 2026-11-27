import type { Metadata } from "next";
import { Section } from "@/components/site/sections/section";
import { Badge, ButtonLink } from "@/components/ui";
import { cartPath, exampleCheckoutPath, localizedPath } from "@/lib/site/public-paths";
import { getCurrentLocale } from "@/server/i18n/current-locale";
import { getMessages } from "@/server/i18n/messages";
import { buildPageMetadata } from "@/server/site/page-metadata";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getCurrentLocale();
  const { metadata, shop } = await getMessages(locale);

  return {
    ...buildPageMetadata({
      locale,
      path: exampleCheckoutPath,
      title: shop.cart.exampleCheckout.title,
      description: metadata.description,
    }),
    robots: { index: false },
  };
}

// Where "Finalizar compra" leads while the store is not connected (spec 007,
// T9): the cart is an example, and no order is taken.
export default async function ExampleCheckout() {
  const locale = await getCurrentLocale();
  const { shop } = await getMessages(locale);

  return (
    <Section id="example-checkout" level={1} eyebrow={shop.home.title} title={shop.cart.exampleCheckout.title}>
      <div>
        <Badge tone="inverse" variant="solid">
          {shop.featured.example}
        </Badge>
      </div>
      <p className="text-lg leading-body">{shop.cart.exampleCheckout.text}</p>
      <div>
        <ButtonLink href={localizedPath(locale, cartPath)} iconLeft="arrow-left" variant="secondary">
          {shop.cart.exampleCheckout.back}
        </ButtonLink>
      </div>
    </Section>
  );
}
