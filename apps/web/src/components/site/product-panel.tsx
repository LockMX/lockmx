"use client";

// Source: 01-app/03-api-reference/03-file-conventions/parallel-routes.md
// (bundled Next.js docs), "Modals": the panel is closed with `router.back()`,
// so the address goes back to the page it opened over.
import { useRouter } from "next/navigation";
import { Dialog } from "@/components/ui";

type ProductPanelProps = {
  /** The product's title, which names the panel. */
  title: string;
  closeLabel: string;
  /** The product view (T3); the panel is bare until then. */
  children?: React.ReactNode;
};

/**
 * A product opened over the page it was clicked on (spec 007, T1). Every way
 * of closing it (the button, Escape, the backdrop) goes back in the history.
 */
export function ProductPanel({ title, closeLabel, children }: ProductPanelProps) {
  const router = useRouter();

  return (
    <Dialog open onClose={() => router.back()} title={title} closeLabel={closeLabel} size="lg">
      {children}
    </Dialog>
  );
}
