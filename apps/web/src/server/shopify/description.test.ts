import { describe, expect, test } from "vitest";
import { toDescription } from "@/server/shopify/description";

const text = (value: string) => ({ kind: "text", text: value });
const bold = (value: string) => ({ kind: "text", text: value, bold: true });
const italic = (value: string) => ({ kind: "text", text: value, italic: true });
const paragraph = (...content: unknown[]) => ({ kind: "paragraph", content });

// The merchant's description, kept with its formatting (spec 007, decision 13).
describe("toDescription", () => {
  // The store's "LockMX Pit Station", 2026-11-27 (T3 notes), shortened.
  test("keeps the paragraphs and the bold and italic text of the store's editor", () => {
    const html = [
      "<p><strong>LockMX Pit Station</strong></p>",
      "<p><em>Everything in its place.</em></p>",
      "<p>A<strong> LockMX Pit Station</strong> é um sistema modular.</p>",
      "<p> </p>",
      "<p><strong>LockMX Pit Station</strong> - Lock it, send it!</p>",
    ].join("\n");

    expect(toDescription(html)).toEqual([
      paragraph(bold("LockMX Pit Station")),
      paragraph(italic("Everything in its place.")),
      paragraph(text("A"), bold(" LockMX Pit Station"), text(" é um sistema modular.")),
      paragraph(bold("LockMX Pit Station"), text(" - Lock it, send it!")),
    ]);
  });

  test("gives no blocks for an empty description", () => {
    expect(toDescription("")).toEqual([]);
    expect(toDescription("<p></p><p> &nbsp; </p><br>")).toEqual([]);
  });

  test("text without tags is one paragraph", () => {
    expect(toDescription("Cabide modular")).toEqual([paragraph(text("Cabide modular"))]);
  });

  test("bold inside italic is both", () => {
    expect(toDescription("<p><em>Muito <b>forte</b></em></p>")).toEqual([
      paragraph(italic("Muito "), { kind: "text", text: "forte", bold: true, italic: true }),
    ]);
  });

  test("collapses white space and trims each block", () => {
    expect(toDescription("<p>\n  Um   cabide\n\tmodular  </p>")).toEqual([paragraph(text("Um cabide modular"))]);
  });

  test("does not double a space across a change of style", () => {
    expect(toDescription("<p>Um <strong> cabide</strong></p>")).toEqual([
      paragraph(text("Um "), bold("cabide")),
    ]);
  });

  test("keeps a line break inside a paragraph, not at its ends", () => {
    expect(toDescription("<p><br>Linha um<br>Linha dois<br></p>")).toEqual([
      paragraph(text("Linha um"), { kind: "break" }, text("Linha dois")),
    ]);
  });

  test("keeps lists, ordered or not", () => {
    expect(toDescription("<ul><li>Aço</li><li><strong>Leve</strong></li></ul><ol><li>Um</li></ol>")).toEqual([
      { kind: "list", ordered: false, items: [[text("Aço")], [bold("Leve")]] },
      { kind: "list", ordered: true, items: [[text("Um")]] },
    ]);
  });

  test("a paragraph inside an item is part of the item", () => {
    expect(toDescription("<ul><li><p>Aço</p></li><li><p>Leve</p></li></ul><p>Depois</p>")).toEqual([
      { kind: "list", ordered: false, items: [[text("Aço")], [text("Leve")]] },
      paragraph(text("Depois")),
    ]);
  });

  test("a list inside a list adds its items to the outer one", () => {
    expect(toDescription("<ul><li>Um<ul><li>Dois</li></ul></li><li>Três</li></ul>")).toEqual([
      { kind: "list", ordered: false, items: [[text("Um")], [text("Dois")], [text("Três")]] },
    ]);
  });

  test("leaves out an empty item and an empty list", () => {
    expect(toDescription("<ul><li> </li></ul><ul><li>Aço</li><li></li></ul>")).toEqual([
      { kind: "list", ordered: false, items: [[text("Aço")]] },
    ]);
  });

  // A heading of the merchant sits below the page's own headings, whatever
  // its level: the page decides the level.
  test("keeps a heading of any level as a heading", () => {
    expect(toDescription("<h1>Montagem</h1><h4>Material</h4>")).toEqual([
      { kind: "heading", content: [text("Montagem")] },
      { kind: "heading", content: [text("Material")] },
    ]);
  });

  test("text around a block becomes paragraphs of its own", () => {
    expect(toDescription("Antes<p>Meio</p>Depois")).toEqual([
      paragraph(text("Antes")),
      paragraph(text("Meio")),
      paragraph(text("Depois")),
    ]);
  });

  test("a div is a paragraph", () => {
    expect(toDescription("<div>Um</div><div>Dois</div>")).toEqual([paragraph(text("Um")), paragraph(text("Dois"))]);
  });

  // Pasted text often brings tags of its own: their text is kept.
  test("keeps the text of tags it does not know", () => {
    expect(
      toDescription('<meta charset="utf-8"><p><span data-mce-fragment="1">Um</span> <u>cabide</u></p>'),
    ).toEqual([paragraph(text("Um cabide"))]);
  });

  // A link is shown as its text: the address of a description is not followed.
  test("keeps the text of a link, not its address", () => {
    expect(toDescription('<p>Ver <a href="https://example.com">o guia</a></p>')).toEqual([
      paragraph(text("Ver o guia")),
    ]);
  });

  test("leaves out scripts, styles, embedded pages and comments with their content", () => {
    expect(
      toDescription(
        '<p>Um<script>alert("x")</script></p><style>p{}</style><iframe src="x">y</iframe><!-- nota --><p>Dois</p>',
      ),
    ).toEqual([paragraph(text("Um")), paragraph(text("Dois"))]);
  });

  test("decodes named and numeric character references", () => {
    expect(toDescription("<p>A &amp; B &lt;3&gt; &quot;x&quot; &#39;y&#39; &#x2014; &euro; &copy;</p>")).toEqual([
      paragraph(text("A & B <3> \"x\" 'y' — € ©")),
    ]);
  });

  test("keeps a reference it does not know as it is", () => {
    expect(toDescription("<p>&unknown; &#xZZ;</p>")).toEqual([paragraph(text("&unknown; &#xZZ;"))]);
  });

  test("a stray angle bracket is text", () => {
    expect(toDescription("<p>2 < 3</p>")).toEqual([paragraph(text("2 < 3"))]);
  });
});
