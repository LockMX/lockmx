import Image from "next/image";
import { Fragment, useId } from "react";
import { PhotoMorph } from "@/components/site/photo-morph";
import { Icon, ScrollRegion } from "@/components/ui";
import { classNames } from "@/components/ui/class-names";
import type { ProductImage } from "@/lib/shop/product";

export type ProductGalleryMosaicLabels = {
  /** The name of the photos as a group, for assistive technology. */
  photos: string;
  /** A photo without alternative text, with `{title}`, `{index}` and `{total}`. */
  photo: string;
};

type ProductGalleryMosaicProps = {
  title: string;
  images: readonly ProductImage[];
  labels: ProductGalleryMosaicLabels;
  /** The name the first photo shares with the card it opened from (T4). */
  firstPhotoTransitionName?: string;
};

// Half of the page from 1024 px, where the mosaic takes the left of the grid;
// most of the screen below it, where the photos slide sideways.
const SIZES = { wide: "(min-width: 1024px) 58vw, 85vw", half: "(min-width: 1024px) 29vw, 85vw" };

const PHOTO = "relative aspect-4/3 w-[85%] shrink-0 snap-start overflow-hidden rounded-md bg-surface-subtle lg:w-auto";

function photoName(labels: ProductGalleryMosaicLabels, title: string, index: number, total: number): string {
  return labels.photo
    .replace("{title}", title)
    .replace("{index}", String(index + 1))
    .replace("{total}", String(total));
}

/**
 * The photos of a product page (spec 007, T3): from 1024 px a mosaic, the
 * first photo wide and the others in two columns; below it, a row that slides
 * sideways. A product without photos shows the neutral placeholder of the
 * cards.
 */
export function ProductGalleryMosaic({
  title,
  images,
  labels,
  firstPhotoTransitionName,
}: ProductGalleryMosaicProps) {
  const nameId = useId();
  // The first photo morphs from the card's: the same name on both.
  const first = (photo: React.ReactNode) =>
    firstPhotoTransitionName ? (
      <PhotoMorph name={firstPhotoTransitionName}>{photo}</PhotoMorph>
    ) : (
      photo
    );

  return (
    <div>
      <span id={nameId} className="sr-only">
        {labels.photos}
      </span>
      <ScrollRegion
        labelledBy={nameId}
        data-photos
        className="flex snap-x snap-mandatory gap-3 lg:grid lg:grid-cols-2 lg:gap-4 lg:overflow-visible"
      >
        {images.length === 0 ? (
          first(
            <div data-photo className={classNames(PHOTO, "w-full lg:col-span-2")}>
              <div data-product-placeholder className="absolute inset-0 grid place-items-center text-ink-300">
                <Icon name="image" size="lg" />
              </div>
            </div>,
          )
        ) : (
          images.map((image, index) => {
            const photo = (
              <div key={image.url} data-photo className={classNames(PHOTO, index === 0 && "lg:col-span-2")}>
                <Image
                  src={image.url}
                  alt={image.altText ?? photoName(labels, title, index, images.length)}
                  fill
                  sizes={index === 0 ? SIZES.wide : SIZES.half}
                  preload={index === 0}
                  className="object-cover"
                />
              </div>
            );
            return index === 0 ? <Fragment key={image.url}>{first(photo)}</Fragment> : photo;
          })
        )}
      </ScrollRegion>
    </div>
  );
}
