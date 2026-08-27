import { describe, expect, it } from "vitest";
import {
  assertAllowedFile,
  textToHtml,
  titleFromFilename,
} from "@/lib/upload";
import { MAX_UPLOAD_BYTES } from "@/lib/constants";
import { ApiError } from "@/lib/api";

describe("assertAllowedFile", () => {
  it("accepts the two supported extensions", () => {
    expect(() => assertAllowedFile("notes.txt", 10)).not.toThrow();
    expect(() => assertAllowedFile("readme.md", 10)).not.toThrow();
  });

  it("accepts an uppercase extension", () => {
    expect(() => assertAllowedFile("NOTES.TXT", 10)).not.toThrow();
  });

  it("rejects an unsupported type", () => {
    expect(() => assertAllowedFile("report.pdf", 10)).toThrow(ApiError);
  });

  it("rejects a file that only looks like text in the middle of its name", () => {
    expect(() => assertAllowedFile("notes.txt.exe", 10)).toThrow(ApiError);
  });

  it("rejects a file with no extension", () => {
    expect(() => assertAllowedFile("notes", 10)).toThrow(ApiError);
  });

  it("rejects a file over the size limit", () => {
    expect(() => assertAllowedFile("big.txt", MAX_UPLOAD_BYTES + 1)).toThrow(
      ApiError
    );
  });
});

describe("titleFromFilename", () => {
  it("uses the filename without its extension", () => {
    expect(titleFromFilename("meeting-notes.md")).toBe("meeting-notes");
  });

  it("keeps dots inside the name", () => {
    expect(titleFromFilename("v1.2.notes.txt")).toBe("v1.2.notes");
  });
});

describe("textToHtml", () => {
  it("turns each line into a paragraph", () => {
    expect(textToHtml("one\ntwo")).toBe("<p>one</p><p>two</p>");
  });

  it("preserves blank lines as empty paragraphs", () => {
    expect(textToHtml("one\n\ntwo")).toBe("<p>one</p><p></p><p>two</p>");
  });

  it("normalizes Windows line endings", () => {
    expect(textToHtml("one\r\ntwo")).toBe("<p>one</p><p>two</p>");
  });

  it("escapes markup so an uploaded file cannot inject HTML", () => {
    expect(textToHtml("<script>alert(1)</script>")).toBe(
      "<p>&lt;script&gt;alert(1)&lt;/script&gt;</p>"
    );
  });

  it("returns nothing for an empty file", () => {
    expect(textToHtml("   \n  ")).toBe("");
  });
});
