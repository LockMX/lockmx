"use client";

// Sources: the bundled Next.js guide 01-app/02-guides/view-transitions.md
// (navigations are transitions, so a ViewTransition animates on navigation;
// "Crossfade content within the same route": a changed `key` makes the old and
// new content an exit and an enter), and https://react.dev/reference/react/ViewTransition
// (read 2026-11-26: `enter` and `exit` activate when a boundary is inserted or
// deleted in a Transition; `default="none"` turns every other trigger off; a
// class name is added as `view-transition-class`), and
// 01-app/03-api-reference/04-functions/use-selected-layout-segments.md (the
// active segments below the layout, without the query).
import { useSelectedLayoutSegments } from "next/navigation";
import { useState, ViewTransition } from "react";

// The slot of the marketing layout that holds the product panel.
const PANEL_SLOT = "modal";

// The slot shows an intercepted page, `(.)products/...`: a product is open in
// the panel. Every other page of the slot is empty. The segments Next.js 16.3
// gives for the slot start with a marker of its own (seen in the browser:
// `["(__SLOT__)", "(.)products", "example-rear-tyre"]`), so the interception
// is looked for in any of them.
function isPanelOpen(slotSegments: string[]): boolean {
  return slotSegments.some((segment) => segment.startsWith("(."));
}

/**
 * Crossfades the content of the page when the page changes. Follows the
 * segments of the page under the layout, not the address: a change of the
 * query only (a filter) is an update of the same boundary, which does not
 * animate and keeps the focus where it was, and a product opened in the panel
 * changes the address but not the page behind it (spec 007, T1). The look of
 * the crossfade is in globals.css (`page`).
 *
 * A page left from under the open panel keeps the boundary, so no view
 * transition starts: the panel's modal dialog leaves the top layer in the
 * same commit, and that during a view transition crashed WebKit (spec 007, T1
 * notes). React starts one whenever a boundary is inserted or removed, even
 * with "none" as its animation (react-dom-client, `trackEnterViewTransitions`).
 */
export function PageTransition({ children }: { children: React.ReactNode }) {
  const page = useSelectedLayoutSegments().join("/");
  const panelOpen = isPanelOpen(useSelectedLayoutSegments(PANEL_SLOT));
  // `generation` counts the boundaries: a new page gets the next one, unless
  // it was reached from under the panel. A count and not the page, so a later
  // return to the page the panel was over is still a new boundary.
  const [shown, setShown] = useState({ page, panelOpen, generation: 0 });

  // Information from the previous render (react.dev, useState, "Storing
  // information from previous renders").
  if (shown.page !== page || shown.panelOpen !== panelOpen) {
    const newBoundary = shown.page !== page && !shown.panelOpen;
    setShown({ page, panelOpen, generation: shown.generation + (newBoundary ? 1 : 0) });
  }

  return (
    <ViewTransition key={shown.generation} enter="page" exit="page" default="none">
      {children}
    </ViewTransition>
  );
}
