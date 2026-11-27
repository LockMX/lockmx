"use client";

import { useEffect, useState, useSyncExternalStore, ViewTransition } from "react";
import { usesSafariEngine } from "@/lib/site/browser-engine";

// The user agent does not change while the page is open.
function subscribe(): () => void {
  return () => {};
}

/**
 * Whether a product's photo morphs between its card and the panel (spec 007,
 * T4): not in the Safari engine, which crashed after it (T4 notes, decided by
 * the owner). Never on the server, which cannot know the browser: a page
 * renders without it and takes it on once it runs in the browser.
 */
export function usePhotoMorph(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => !usesSafariEngine(navigator.userAgent),
    () => false,
  );
}

/**
 * False when a component appears, true from the next frame. A card
 * that comes with a change of page takes its name only once it is in place:
 * named as it arrives, it would pair with the same product's card on the page
 * left and fly across. A transition type on the card's link would say the
 * same, but Next.js 16.3 lost it on some navigations (spec 007, T4 notes).
 */
export function useSettled(): boolean {
  const [settled, setSettled] = useState(false);
  useEffect(() => {
    const frame = requestAnimationFrame(() => setSettled(true));
    return () => cancelAnimationFrame(frame);
  }, []);
  return settled;
}

type PhotoMorphProps = {
  /** Shared with the same photo elsewhere: one at a time in the page. */
  name: string;
  children: React.ReactNode;
};

/**
 * A photo that morphs from or into the element of the same name, through
 * React's `ViewTransition` (bundled Next.js guide 01-app/02-guides/view-transitions.md,
 * "Morph a thumbnail into a hero image": `share` with `default="none"`, or the
 * pair stops morphing). Where the morph is left out, the photo alone.
 */
export function PhotoMorph({ name, children }: PhotoMorphProps) {
  if (!usePhotoMorph()) return children;
  return (
    <ViewTransition name={name} share="morph" default="none">
      {children}
    </ViewTransition>
  );
}
