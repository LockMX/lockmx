import type { DescriptionBlock, DescriptionRun } from "@/lib/shop/product";

function runsText(runs: readonly DescriptionRun[]): string {
  return runs.map((run) => (run.kind === "text" ? run.text : " ")).join("");
}

// The description as one line of text, for a page's metadata.
export function descriptionText(blocks: readonly DescriptionBlock[]): string {
  return blocks
    .flatMap((block) => (block.kind === "list" ? block.items.map(runsText) : [runsText(block.content)]))
    .join(" ")
    .replace(/\s+/g, " ")
    .trim();
}
