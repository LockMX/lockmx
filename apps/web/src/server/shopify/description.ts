import "server-only";
import type { DescriptionBlock, DescriptionRun } from "@/lib/shop/product";

// The merchant's description (`descriptionHtml`) as blocks of text, so the
// page keeps its paragraphs and formatting (spec 007, decision 13, revised on
// 2026-11-27). The page renders the blocks as React elements and never the
// merchant's HTML, so a mistake here can garble the text but cannot add markup
// to the page. Kept: paragraphs, headings, lists, bold, italic and line
// breaks. Every attribute is dropped, a link keeps only its text, an unknown
// tag keeps its text, and a script, style or embedded page goes with its
// content. Character references: https://html.spec.whatwg.org/multipage/named-characters.html

const DROPPED_WITH_CONTENT = /<(script|style|iframe|noscript|template|svg|object)\b[^>]*>[\s\S]*?<\/\1\s*>/gi;
const COMMENT = /<!--[\s\S]*?-->/g;
const TOKEN = /<(\/?)([a-zA-Z][a-zA-Z0-9]*)\b[^>]*>|[^<]+|</g;

const PARAGRAPHS = new Set(["p", "div", "blockquote", "section", "article"]);
const HEADINGS = new Set(["h1", "h2", "h3", "h4", "h5", "h6"]);
const BOLD = new Set(["strong", "b"]);
const ITALIC = new Set(["em", "i"]);

// The references a rich text editor writes; any other is kept as it is.
const NAMED_REFERENCES: Record<string, string> = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  nbsp: " ",
  ndash: "–",
  mdash: "—",
  hellip: "…",
  lsquo: "‘",
  rsquo: "’",
  ldquo: "“",
  rdquo: "”",
  laquo: "«",
  raquo: "»",
  euro: "€",
  copy: "©",
  reg: "®",
  trade: "™",
  deg: "°",
};

function codePoint(reference: string): string | undefined {
  const value = reference[1]?.toLowerCase() === "x" ? parseInt(reference.slice(2), 16) : parseInt(reference.slice(1), 10);
  const valid = value > 0 && value <= 0x10ffff && (value < 0xd800 || value > 0xdfff);
  return valid ? String.fromCodePoint(value) : undefined;
}

function decode(text: string): string {
  return text.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (whole, reference: string) =>
    (reference.startsWith("#") ? codePoint(reference) : NAMED_REFERENCES[reference]) ?? whole,
  );
}

function sameStyle(a: DescriptionRun, b: DescriptionRun): boolean {
  return a.kind === "text" && b.kind === "text" && a.bold === b.bold && a.italic === b.italic;
}

// White space collapsed as a browser shows it, no space doubled across a
// change of style, no space or line break at the ends, and runs of one style
// joined. Empty when there is no text.
function tidy(runs: DescriptionRun[]): DescriptionRun[] {
  const tidied: DescriptionRun[] = [];
  let afterSpace = true;
  for (const run of runs) {
    if (run.kind === "break") {
      if (tidied.length > 0) tidied.push(run);
      afterSpace = true;
      continue;
    }
    let text = run.text.replace(/\s+/g, " ");
    if (afterSpace) text = text.replace(/^ /, "");
    if (text === "") continue;
    afterSpace = text.endsWith(" ");
    const last = tidied.at(-1);
    if (last?.kind === "text" && sameStyle(last, run)) last.text += text;
    else tidied.push({ ...run, text });
  }

  while (tidied.length > 0) {
    const last = tidied.at(-1)!;
    if (last.kind === "text") last.text = last.text.replace(/ $/, "");
    if (last.kind === "break" || last.text === "") tidied.pop();
    else break;
  }
  return tidied;
}

type Opening = "paragraph" | "heading" | "item";

class DescriptionBuilder {
  readonly blocks: DescriptionBlock[] = [];
  private runs: DescriptionRun[] = [];
  private opening: Opening = "paragraph";
  private list: { ordered: boolean; items: DescriptionRun[][] } | undefined;
  private listDepth = 0;
  private bold = 0;
  private italic = 0;

  text(raw: string): void {
    this.runs.push({
      kind: "text",
      text: decode(raw),
      ...(this.bold > 0 && { bold: true }),
      ...(this.italic > 0 && { italic: true }),
    });
  }

  tag(name: string, closing: boolean): void {
    const step = closing ? -1 : 1;
    if (BOLD.has(name)) this.bold = Math.max(0, this.bold + step);
    else if (ITALIC.has(name)) this.italic = Math.max(0, this.italic + step);
    else if (name === "br") this.runs.push({ kind: "break" });
    else if (name === "ul" || name === "ol") this.listTag(name === "ol", closing);
    else if (name === "li") this.startBlock("item");
    else if (this.list) return; // a paragraph inside a list item is part of it
    else if (PARAGRAPHS.has(name)) this.startBlock("paragraph");
    else if (HEADINGS.has(name)) this.startBlock(closing ? "paragraph" : "heading");
  }

  end(): DescriptionBlock[] {
    this.flush();
    this.closeList();
    return this.blocks;
  }

  // An opening or a closing tag ends the text before it.
  private startBlock(opening: Opening): void {
    this.flush();
    this.opening = this.list ? "item" : opening;
  }

  // A list inside a list adds its items to the outer one.
  private listTag(ordered: boolean, closing: boolean): void {
    this.flush();
    if (!closing) {
      this.listDepth += 1;
      this.list ??= { ordered, items: [] };
      this.opening = "item";
      return;
    }
    this.listDepth = Math.max(0, this.listDepth - 1);
    if (this.listDepth === 0) this.closeList();
  }

  private closeList(): void {
    if (this.list && this.list.items.length > 0) this.blocks.push({ kind: "list", ...this.list });
    this.list = undefined;
    this.opening = "paragraph";
  }

  private flush(): void {
    const content = tidy(this.runs);
    this.runs = [];
    if (content.length === 0) return;
    if (this.list) this.list.items.push(content);
    else this.blocks.push({ kind: this.opening === "heading" ? "heading" : "paragraph", content });
  }
}

export function toDescription(html: string): DescriptionBlock[] {
  const builder = new DescriptionBuilder();
  const cleaned = html.replace(COMMENT, "").replace(DROPPED_WITH_CONTENT, "");
  for (const [token, closing, name] of cleaned.matchAll(TOKEN)) {
    if (name) builder.tag(name.toLowerCase(), closing === "/");
    else builder.text(token);
  }
  return builder.end();
}
