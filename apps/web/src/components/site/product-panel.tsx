"use client";

// Sources: 01-app/03-api-reference/03-file-conventions/parallel-routes.md
// (bundled Next.js docs), "Modals": the panel is closed with `router.back()`,
// so the address goes back to the page it opened over; and
// https://react.dev/reference/react/ViewTransition (read 2026-11-27): React
// runs the layout effects of a navigation before it measures the page.
import { useRouter } from "next/navigation";
import { useEffect, useLayoutEffect, useRef } from "react";
import { usePhotoMorph } from "@/components/site/photo-morph";
import { IconButton } from "@/components/ui";

type ProductPanelProps = {
  /** The product's title, which names the panel. */
  title: string;
  closeLabel: string;
  /** The product view. */
  children: React.ReactNode;
};

/**
 * A product opened over the page it was clicked on (spec 007, T4): a native
 * modal dialog, so the page behind is inert and the focus stays inside. On a
 * wide screen it takes the full width and most of the height, the page
 * darkened above and below, and the close button sits above it; on a phone it
 * fills the screen, the button over it. Every way of closing it (the button,
 * Escape, the backdrop) goes back in the history, which takes the panel away.
 * Not the `Dialog` primitive, whose header and sizes are those of a short
 * dialog (T4 notes).
 */
export function ProductPanel({ title, closeLabel, children }: ProductPanelProps) {
  const router = useRouter();
  const element = useRef<HTMLDialogElement>(null);
  const opener = useRef<Element | null>(null);
  const pressedBackdrop = useRef(false);
  // Where the photo morphs from its card, the morph is the entrance.
  const morph = usePhotoMorph();

  // Opened in a layout effect, so the panel is showing when the view
  // transition of the navigation captures it and its photo can morph.
  useLayoutEffect(() => {
    const dialog = element.current;
    if (!dialog || dialog.open) return;
    opener.current = document.activeElement;
    dialog.showModal();
  }, []);

  // The panel goes away with the navigation, not with `close()`, so the
  // browser does not give the focus back: this does, once the panel is gone.
  useEffect(
    () => () => {
      const previous = opener.current;
      if (previous instanceof HTMLElement && previous.isConnected) previous.focus({ preventScroll: true });
    },
    [],
  );

  function close() {
    router.back();
  }

  // Escape: the browser would close the dialog itself; the history does.
  function handleCancel(event: React.SyntheticEvent<HTMLDialogElement>) {
    if (event.target !== event.currentTarget) return;
    event.preventDefault();
    close();
  }

  // A click on the backdrop reaches the dialog element itself. The press must
  // have started there too, or selecting text out of the panel would close it.
  function handleClick(event: React.MouseEvent<HTMLDialogElement>) {
    if (pressedBackdrop.current && event.target === event.currentTarget) close();
    pressedBackdrop.current = false;
  }

  return (
    <dialog
      ref={element}
      aria-label={title}
      data-rise={morph ? undefined : ""}
      onCancel={handleCancel}
      onPointerDown={(event) => {
        pressedBackdrop.current = event.target === event.currentTarget;
      }}
      onClick={handleClick}
      className="m-auto h-dvh max-h-none w-full max-w-none overflow-hidden bg-transparent p-0 text-text-body backdrop:bg-surface-backdrop lg:h-(--height-panel)"
    >
      <div className="relative flex h-full flex-col">
        <div className="absolute top-3 right-3 z-10 lg:static lg:flex lg:justify-end lg:px-gutter lg:pb-3">
          <IconButton icon="x" variant="secondary" label={closeLabel} onClick={close} />
        </div>
        {/* The panel scrolls on its own, with no header above: what sticks
            below the header (`top-header`, `top: var(--header-height)`)
            sticks to its top here. */}
        <div data-panel-body className="min-h-0 flex-1 overflow-y-auto bg-surface-page [--header-height:0px]">
          {children}
        </div>
      </div>
    </dialog>
  );
}
