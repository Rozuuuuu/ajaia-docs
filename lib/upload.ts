/**
 * Turning an uploaded text file into a document.
 *
 * Nothing is written to disk: Vercel's filesystem is ephemeral, so the file is
 * read into memory, converted to editor markup, and only that text is stored.
 */
import { badRequest } from "@/lib/api";
import {
  ALLOWED_EXTENSIONS,
  ALLOWED_EXTENSIONS_LABEL,
  DEFAULT_TITLE,
  MAX_CONTENT_LENGTH,
  MAX_TITLE_LENGTH,
  MAX_UPLOAD_BYTES,
} from "@/lib/constants";


export function assertAllowedFile(filename: string, sizeInBytes: number): void {
  const extension = filename.slice(filename.lastIndexOf(".")).toLowerCase();
  if (!ALLOWED_EXTENSIONS.includes(extension as (typeof ALLOWED_EXTENSIONS)[number])) {
    throw badRequest(
      `Unsupported file type. Only ${ALLOWED_EXTENSIONS_LABEL} files can be uploaded.`
    );
  }
  if (sizeInBytes > MAX_UPLOAD_BYTES) {
    throw badRequest(
      `That file is too large. The limit is ${MAX_UPLOAD_BYTES / 1000}KB.`
    );
  }
}

/** `meeting-notes.md` becomes `meeting-notes`. */
export function titleFromFilename(filename: string): string {
  const base = filename.slice(0, filename.lastIndexOf(".")) || filename;
  const trimmed = base.trim();
  if (trimmed.length === 0) return DEFAULT_TITLE;
  return trimmed.slice(0, MAX_TITLE_LENGTH);
}

const escapeHtml = (text: string) =>
  text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/**
 * Converts plain text to the HTML the editor stores. Each line becomes a
 * paragraph, which preserves the shape of the original file. Markdown syntax is
 * kept as literal text rather than rendered — parsing it is out of scope, and
 * silently reinterpreting the user's file would be worse than showing it as-is.
 */
export function textToHtml(text: string): string {
  const normalized = text.replace(/\r\n/g, "\n").replace(/\r/g, "\n");
  if (normalized.trim().length === 0) return "";
  return normalized
    .split("\n")
    .map((line) => (line.length === 0 ? "<p></p>" : `<p>${escapeHtml(line)}</p>`))
    .join("");
}

export function assertContentFits(html: string): void {
  if (html.length > MAX_CONTENT_LENGTH) {
    throw badRequest("That file's contents are too large to store.");
  }
}
