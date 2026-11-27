import { classNames } from "@/components/ui/class-names";
import type { StockState } from "@/lib/shop/stock-state";

export type StockStatusLabels = Record<StockState, { title: string; line: string }>;

type StockStatusProps = {
  state: StockState;
  labels: StockStatusLabels;
};

const STATE_CLASSES: Record<StockState, { box: string; dot: string }> = {
  "in-stock": { box: "border-status-success bg-status-success-bg", dot: "bg-status-success" },
  "on-order": { box: "border-status-warning bg-status-warning-bg", dot: "bg-status-warning" },
  unavailable: { box: "border-status-danger bg-status-danger-bg", dot: "bg-status-danger" },
};

/**
 * The stock box of a product (spec 007, decisions 4 and 11): a light box with
 * a side bar and a dot in the colour of the state, the state and a line below
 * it. The words always say the state; the colour only repeats it.
 */
export function StockStatus({ state, labels }: StockStatusProps) {
  const classes = STATE_CLASSES[state];
  const { title, line } = labels[state];

  return (
    <div
      data-stock={state}
      className={classNames("flex gap-3 rounded-md border-s-4 px-4 py-3", classes.box)}
    >
      <span data-stock-dot aria-hidden="true" className={classNames("mt-1.5 size-2 shrink-0 rounded-pill", classes.dot)} />
      <div className="flex flex-col gap-0.5">
        <p className="text-sm leading-snug font-bold text-text-strong">{title}</p>
        <p className="text-sm leading-snug text-text-muted">{line}</p>
      </div>
    </div>
  );
}
