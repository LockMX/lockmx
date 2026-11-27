"use client";

// Sources: the WAI-ARIA dialog pattern (https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/,
// read 2026-11-27) and https://react.dev/reference/react/ViewTransition (read
// 2026-11-27): React runs the layout effects of a transition before it
// measures the page, so the viewer is showing when its photo is captured.
import Image from "next/image";
import { useLayoutEffect, useRef } from "react";
import { place, photoName } from "@/components/site/photo-name";
import { PhotoMorph } from "@/components/site/photo-morph";
import { IconButton } from "@/components/ui";
import { classNames } from "@/components/ui/class-names";
import type { ProductImage } from "@/lib/shop/product";
import { stepIndex } from "@/lib/site/step-index";

export type ProductPhotoViewerLabels = {
  /** A photo without alternative text, with `{title}`, `{index}` and `{total}`. */
  photo: string;
  viewer: {
    /** With `{title}`. */
    name: string;
    /** With `{index}` and `{total}`. */
    counter: string;
    previous: string;
    next: string;
    thumbnails: string;
    close: string;
  };
};

type ProductPhotoViewerProps = {
  title: string;
  images: readonly ProductImage[];
  /** The photo shown. */
  index: number;
  onIndexChange: (index: number) => void;
  labels: ProductPhotoViewerLabels;
  onClose: () => void;
  /** The name the large photo shares with the mosaic photo of the same index. */
  transitionName?: (index: number) => string;
};

const STEP_KEYS: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1 };

/**
 * A product's photos opened large (spec 007, T5): a native modal dialog, the
 * photo in the centre, the thumbnails in a column on the left from 768 px and
 * in a row at the bottom below it. The buttons, the arrow keys and the
 * thumbnails move between the photos, wrapping around. Escape closes only the
 * viewer, so in the product panel the panel stays open.
 */
export function ProductPhotoViewer({
  title,
  images,
  index,
  onIndexChange,
  labels,
  onClose,
  transitionName,
}: ProductPhotoViewerProps) {
  const element = useRef<HTMLDialogElement>(null);
  const total = images.length;
  const image = images[index];
  const name = (at: number) => photoName(images[at], labels.photo, title, at, total);

  useLayoutEffect(() => {
    const dialog = element.current;
    if (dialog && !dialog.open) dialog.showModal();
  }, []);

  function step(by: number) {
    onIndexChange(stepIndex(index, by, total));
  }

  // Escape: the browser would close the dialog itself, and the panel around
  // it must not hear of it.
  function handleCancel(event: React.SyntheticEvent<HTMLDialogElement>) {
    if (event.target !== event.currentTarget) return;
    event.preventDefault();
    event.stopPropagation();
    onClose();
  }

  function handleKeyDown(event: React.KeyboardEvent<HTMLDialogElement>) {
    const by = STEP_KEYS[event.key];
    if (by === undefined) return;
    event.preventDefault();
    step(by);
  }

  const photo = (
    <div data-viewer-photo className="relative size-full">
      <Image
        src={image.url}
        alt={name(index)}
        fill
        sizes="(min-width: 768px) calc(100vw - 8rem), 100vw"
        className="object-contain"
      />
    </div>
  );

  return (
    <dialog
      ref={element}
      aria-label={labels.viewer.name.replace("{title}", title)}
      data-surface="inverse"
      onCancel={handleCancel}
      onKeyDown={handleKeyDown}
      className="m-0 size-full max-h-none max-w-none overflow-hidden bg-surface-inverse p-0 text-text-inverse backdrop:bg-surface-inverse"
    >
      <div className="flex size-full flex-col gap-3 p-3 md:grid md:grid-cols-[6rem_minmax(0,1fr)] md:grid-rows-[auto_minmax(0,1fr)] md:gap-4 md:p-gutter">
        <div className="flex items-center justify-between gap-4 md:col-start-2">
          <p aria-live="polite" className="font-mono text-sm">
            {place(labels.viewer.counter, index, total)}
          </p>
          <IconButton icon="x" variant="ghost-inverse" label={labels.viewer.close} onClick={onClose} />
        </div>

        <div className="relative flex min-h-0 flex-1 items-center gap-2 md:col-start-2">
          <IconButton icon="arrow-left" variant="ghost-inverse" label={labels.viewer.previous} onClick={() => step(-1)} />
          <div className="relative size-full min-w-0">
            {transitionName ? <PhotoMorph name={transitionName(index)}>{photo}</PhotoMorph> : photo}
          </div>
          <IconButton icon="arrow-right" variant="ghost-inverse" label={labels.viewer.next} onClick={() => step(1)} />
        </div>

        <div
          role="group"
          aria-label={labels.viewer.thumbnails}
          className="flex shrink-0 gap-2 overflow-x-auto md:col-start-1 md:row-span-2 md:row-start-1 md:flex-col md:overflow-x-visible md:overflow-y-auto"
        >
          {images.map((thumbnail, at) => (
            <button
              key={thumbnail.url}
              type="button"
              aria-label={name(at)}
              aria-current={at === index ? "true" : undefined}
              onClick={() => onIndexChange(at)}
              className={classNames(
                "relative aspect-4/3 w-16 shrink-0 overflow-hidden rounded-sm border-2 md:w-full",
                at === index ? "border-yellow" : "border-transparent opacity-60 hover:opacity-100",
              )}
            >
              <Image src={thumbnail.url} alt="" fill sizes="6rem" className="object-cover" />
            </button>
          ))}
        </div>
      </div>
    </dialog>
  );
}
