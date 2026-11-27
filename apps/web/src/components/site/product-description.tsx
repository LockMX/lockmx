import { classNames } from "@/components/ui/class-names";
import type { DescriptionBlock, DescriptionRun } from "@/lib/shop/product";

type ProductDescriptionProps = {
  blocks: readonly DescriptionBlock[];
};

function Run({ run }: { run: DescriptionRun }) {
  if (run.kind === "break") return <br />;
  let content: React.ReactNode = run.text;
  if (run.italic) content = <em>{content}</em>;
  if (run.bold) content = <strong className="font-semibold text-text-strong">{content}</strong>;
  return content;
}

function Runs({ runs }: { runs: readonly DescriptionRun[] }) {
  return runs.map((run, index) => <Run key={index} run={run} />);
}

function Block({ block }: { block: DescriptionBlock }) {
  switch (block.kind) {
    case "heading":
      return (
        <h3 className="mt-2 text-heading-sm leading-snug font-bold text-text-strong">
          <Runs runs={block.content} />
        </h3>
      );
    case "paragraph":
      return (
        <p>
          <Runs runs={block.content} />
        </p>
      );
    case "list": {
      const List = block.ordered ? "ol" : "ul";
      return (
        <List className={classNames("flex flex-col gap-2 ps-6", block.ordered ? "list-decimal" : "list-disc")}>
          {block.items.map((item, index) => (
            <li key={index}>
              <Runs runs={item} />
            </li>
          ))}
        </List>
      );
    }
  }
}

/**
 * The merchant's description, from blocks the server made of it (spec 007,
 * decision 13): React elements only, never the merchant's HTML. The page gives
 * the heading of the details; a heading of the merchant is a level below it.
 */
export function ProductDescription({ blocks }: ProductDescriptionProps) {
  return (
    <div className="flex flex-col gap-4 text-md leading-body break-words">
      {blocks.map((block, index) => (
        <Block key={index} block={block} />
      ))}
    </div>
  );
}
