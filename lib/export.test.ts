import { describe, expect, it } from "vitest";
import { htmlToMarkdown, markdownFilename } from "@/lib/export";

describe("htmlToMarkdown", () => {
  it("converts headings", () => {
    expect(htmlToMarkdown("<h1>Title</h1><h2>Section</h2>")).toBe(
      "# Title\n\n## Section"
    );
  });

  it("converts inline marks", () => {
    expect(htmlToMarkdown("<p><strong>bold</strong> and <em>italic</em></p>")).toBe(
      "**bold** and _italic_"
    );
  });

  it("keeps underline as HTML, which Markdown has no syntax for", () => {
    expect(htmlToMarkdown("<p><u>under</u></p>")).toBe("<u>under</u>");
  });

  it("numbers ordered lists and dashes bulleted ones", () => {
    expect(htmlToMarkdown("<ol><li>one</li><li>two</li></ol>")).toBe(
      "1. one\n2. two"
    );
    expect(htmlToMarkdown("<ul><li>one</li><li>two</li></ul>")).toBe(
      "- one\n- two"
    );
  });

  it("prefixes blockquote lines", () => {
    expect(htmlToMarkdown("<blockquote><p>quoted</p></blockquote>")).toBe(
      "> quoted"
    );
  });

  it("decodes entities without double-decoding an escaped ampersand", () => {
    expect(htmlToMarkdown("<p>a &amp; b &lt;tag&gt;</p>")).toBe("a & b <tag>");
    expect(htmlToMarkdown("<p>&amp;lt;</p>")).toBe("&lt;");
  });

  it("returns nothing for empty content", () => {
    expect(htmlToMarkdown("")).toBe("");
    expect(htmlToMarkdown("<p></p>")).toBe("");
  });

  it("keeps the words when it meets a tag it does not model", () => {
    expect(htmlToMarkdown("<p>before <mark>kept</mark> after</p>")).toBe(
      "before kept after"
    );
  });
});

describe("markdownFilename", () => {
  it("slugifies the title", () => {
    expect(markdownFilename("Q3 Plan")).toBe("q3-plan.md");
    expect(markdownFilename("Notes: 2026 / draft")).toBe("notes-2026-draft.md");
  });

  it("falls back when a title has no usable characters", () => {
    expect(markdownFilename("!!!")).toBe("document.md");
  });
});
