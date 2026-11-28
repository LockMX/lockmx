import { useId } from "react";
import { ProductDescription } from "@/components/site/product-description";
import {
  ProductGalleryMosaic,
  type ProductGalleryMosaicLabels,
} from "@/components/site/product-gallery-mosaic";
import { ProductBuy, type ProductBuyLabels } from "@/components/site/product-buy";
import { ProductQuote, type ProductQuoteLabels } from "@/components/site/product-quote";
import { Badge } from "@/components/ui";
import type { Locale } from "@/lib/i18n/config";
import type { ProductDetail, ProductSpecification } from "@/lib/shop/product";
import { sharedSku } from "@/lib/shop/variants";
import { contactEmail } from "@/lib/site/contact";

export type ProductViewLabels = ProductGalleryMosaicLabels &
  ProductBuyLabels & {
    quote: ProductQuoteLabels;
    highlights: string;
    description: string;
    specifications: string;
  };

type ProductViewProps = {
  product: ProductDetail;
  locale: Locale;
  /** The locale amounts are written in, for example `pt-PT`. */
  priceLocale: string;
  labels: ProductViewLabels;
  cartHref: string;
  /** The names of the payment methods the store takes, when known (T8). */
  payment?: readonly string[];
  /** In the panel: the name the first photo shares with the card (T4). */
  photoTransitionName?: string;
};

const SUBHEADING = "font-display text-heading-md leading-snug font-extrabold tracking-display text-text-strong uppercase italic";

function Highlights({ title, highlights }: { title: string; highlights: readonly string[] }) {
  if (highlights.length === 0) return null;
  return (
    <div className="flex flex-col gap-3 border-t border-border-subtle pt-6">
      <h2 className="text-sm font-bold tracking-eyebrow text-text-strong uppercase">{title}</h2>
      <ul className="flex list-disc flex-col gap-1.5 ps-5 text-md leading-body">
        {highlights.map((highlight) => (
          <li key={highlight}>{highlight}</li>
        ))}
      </ul>
    </div>
  );
}

function Specifications({ title, rows }: { title: string; rows: readonly ProductSpecification[] }) {
  const headingId = useId();
  if (rows.length === 0) return null;
  return (
    <div className="flex flex-col gap-4">
      <h2 id={headingId} className={SUBHEADING}>
        {title}
      </h2>
      <table aria-labelledby={headingId} className="w-full border-collapse text-md">
        <tbody>
          {rows.map(({ label, value }, index) => (
            <tr key={index} className="border-b border-border-subtle">
              <th scope="row" className="w-2/5 py-3 pe-4 text-left align-top font-semibold text-text-strong">
                {label}
              </th>
              <td className="py-3 align-top">{value}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/**
 * What the product page and the product panel show (spec 007, T3): the photos
 * on the left and the buying column on the right, which stays below the
 * header while the photos scroll; then the details. One column below 1024 px.
 * Every block without content is left out.
 */
export function ProductView({
  product,
  locale,
  priceLocale,
  labels,
  cartHref,
  payment,
  photoTransitionName,
}: ProductViewProps) {
  const hasDetails = product.description.length > 0 || product.specifications.length > 0;

  return (
    // Room at the bottom below 1024 px for the phone's buying bar (T8).
    <div className="mx-auto flex max-w-page flex-col gap-16 px-gutter pt-10 pb-32 md:pt-16 lg:pb-16">
      <div className="grid items-start gap-10 lg:grid-cols-[7fr_5fr] lg:gap-12">
        <ProductGalleryMosaic
          title={product.title}
          images={product.images}
          labels={labels}
          firstPhotoTransitionName={photoTransitionName}
        />
        <div data-product-buying className="flex flex-col gap-6 lg:sticky lg:top-header lg:pt-6">
          <div className="flex flex-col gap-3">
            <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs leading-tight font-bold tracking-eyebrow text-text-accent uppercase">
              <span>{product.productType}</span>
              {product.isExample && (
                <Badge tone="inverse" variant="solid">
                  {labels.example}
                </Badge>
              )}
            </p>
            <h1 className="font-display text-display-sm leading-display font-extrabold tracking-display text-text-strong uppercase italic">
              {product.title}
            </h1>
          </div>
          <ProductBuy
            product={product}
            locale={locale}
            priceLocale={priceLocale}
            labels={labels}
            cartHref={cartHref}
            payment={payment}
            quote={
              product.madeToMeasure && (
                // The quote goes to the contact address until the client names
                // another (open point 5).
                <ProductQuote
                  to={contactEmail}
                  product={{ title: product.title, sku: sharedSku(product.variants) }}
                  labels={labels.quote}
                />
              )
            }
          />
          <Highlights title={labels.highlights} highlights={product.highlights} />
        </div>
      </div>
      {hasDetails && (
        <div className="grid gap-12 lg:grid-cols-2">
          {product.description.length > 0 && (
            <div className="flex flex-col gap-4">
              <h2 className={SUBHEADING}>{labels.description}</h2>
              <ProductDescription blocks={product.description} />
            </div>
          )}
          <Specifications title={labels.specifications} rows={product.specifications} />
        </div>
      )}
    </div>
  );
}
