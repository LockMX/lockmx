"use client";

// Sources (bundled Next.js docs): 01-app/03-api-reference/04-functions/use-selected-layout-segments.md
// (the active segments of a slot, by its name) and parallel-routes.md, "Modals".
import { useSelectedLayoutSegments } from "next/navigation";
import { createContext, useContext } from "react";

// The slot of the marketing layout that holds the product panel.
export const PANEL_SLOT = "modal";

// The segment of the intercepted product page, `(.)products/[handle]`.
const PANEL_SEGMENT = "(.)products";

/**
 * The handle of the product open in the panel, from the segments of its slot,
 * or nothing. Next.js 16.3 starts the segments of a slot with a marker of its
 * own (seen in the browser: `["(__SLOT__)", "(.)products", "example-rear-tyre"]`).
 */
export function openProductHandle(slotSegments: readonly string[]): string | undefined {
  const index = slotSegments.indexOf(PANEL_SEGMENT);
  return index < 0 ? undefined : slotSegments[index + 1];
}

const OpenProductContext = createContext<string | undefined>(undefined);

/**
 * Tells the page which product is open in the panel (spec 007, T4). From the
 * slot, not the address: the slot changes in the same commit as the panel,
 * while the address of a navigation can change before it, and the card's
 * photo must give up its name in the very commit the panel's photo takes it,
 * or the two do not morph (react.dev, `ViewTransition`, shared elements).
 */
export function OpenProductProvider({ children }: { children: React.ReactNode }) {
  const handle = openProductHandle(useSelectedLayoutSegments(PANEL_SLOT));
  return <OpenProductContext value={handle}>{children}</OpenProductContext>;
}

export function useOpenProduct(): string | undefined {
  return useContext(OpenProductContext);
}
