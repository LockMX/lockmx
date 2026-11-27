"use client";

import Image from "next/image";
import { Fragment, startTransition, useEffect, useId, useRef, useState } from "react";
import { photoName } from "@/components/site/photo-name";
import { PhotoMorph, usePhotoMorph } from "@/components/site/photo-morph";
import { ProductPhotoViewer, type ProductPhotoViewerLabels } from "@/components/site/product-photo-viewer";
import { Icon, ScrollRegion } from "@/components/ui";
import { classNames } from "@/components/ui/class-names";
import type { ProductImage } from "@/lib/shop/product";

export type ProductGalleryMosaicLabels = ProductPhotoViewerLabels & {
  /** The name of the photos as a group, for assistive technology. */
  photos: string;
  /** The button over a photo that opens the viewer, with `{photo}`. */
  enlarge: string;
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

// The magnifier follows the pointer (globals.css, `data-magnify`).
function followPointer(event: React.PointerEvent<HTMLElement>) {
  const box = event.currentTarget.getBoundingClientRect();
  event.currentTarget.style.setProperty("--zoom-x", `${((event.clientX - box.left) / box.width) * 100}%`);
  event.currentTarget.style.setProperty("--zoom-y", `${((event.clientY - box.top) / box.height) * 100}%`);
}

/**
 * The photos of a product page (spec 007, T3): from 1024 px a mosaic, the
 * first photo wide and the others in two columns; below it, a row that slides
 * sideways. A product without photos shows the neutral placeholder of the
 * cards. A photo magnifies under the pointer and opens the viewer (T5), where
 * it grows into the large photo and, on close, goes back to the photo shown.
 */
export function ProductGalleryMosaic({
  title,
  images,
  labels,
  firstPhotoTransitionName,
}: ProductGalleryMosaicProps) {
  const nameId = useId();
  const morph = usePhotoMorph();
  const [opened, setOpened] = useState<number | null>(null);
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);
  const returnFocus = useRef<number | null>(null);
  const viewerName = (index: number) => `product-viewer-${nameId.replace(/[^a-zA-Z0-9_-]/g, "_")}-${index}`;

  // The viewer leaves with a change of state, not with `close()`, so the
  // browser does not give the focus back: this does, to the photo it showed.
  useEffect(() => {
    if (opened !== null || returnFocus.current === null) return;
    buttons.current[returnFocus.current]?.focus({ preventScroll: true });
    returnFocus.current = null;
  }, [opened]);

  function open(index: number) {
    startTransition(() => setOpened(index));
  }

  function close() {
    returnFocus.current = opened;
    startTransition(() => setOpened(null));
  }

  // The first photo morphs from the card's: the same name on both.
  const first = (photo: React.ReactNode) =>
    firstPhotoTransitionName ? <PhotoMorph name={firstPhotoTransitionName}>{photo}</PhotoMorph> : photo;

  // Named apart in the mosaic; the photo the viewer shows gives its name up
  // to the viewer while it is open, so the two morph into each other: on
  // open, and on close into the photo shown last.
  const named = (index: number, picture: React.ReactNode) =>
    morph && opened !== index ? <PhotoMorph name={viewerName(index)}>{picture}</PhotoMorph> : picture;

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
        {images.length === 0
          ? first(
              <div data-photo className={classNames(PHOTO, "w-full lg:col-span-2")}>
                <div data-product-placeholder className="absolute inset-0 grid place-items-center text-ink-300">
                  <Icon name="image" size="lg" />
                </div>
              </div>,
            )
          : images.map((image, index) => {
              const name = photoName(image, labels.photo, title, index, images.length);
              const photo = (
                <button
                  key={image.url}
                  ref={(button) => {
                    buttons.current[index] = button;
                  }}
                  type="button"
                  data-photo
                  data-magnify
                  aria-label={labels.enlarge.replace("{photo}", name)}
                  onClick={() => open(index)}
                  onPointerMove={followPointer}
                  className={classNames(PHOTO, "cursor-zoom-in text-left", index === 0 && "lg:col-span-2")}
                >
                  {named(
                    index,
                    <div className="absolute inset-0 overflow-hidden">
                      <div data-magnified className="absolute inset-0">
                        <Image
                          src={image.url}
                          alt={name}
                          fill
                          sizes={index === 0 ? SIZES.wide : SIZES.half}
                          preload={index === 0}
                          className="object-cover"
                        />
                      </div>
                    </div>,
                  )}
                </button>
              );
              return index === 0 ? <Fragment key={image.url}>{first(photo)}</Fragment> : photo;
            })}
      </ScrollRegion>
      {opened !== null && (
        <ProductPhotoViewer
          title={title}
          images={images}
          index={opened}
          onIndexChange={setOpened}
          labels={labels}
          onClose={close}
          transitionName={morph ? viewerName : undefined}
        />
      )}
    </div>
  );
}
