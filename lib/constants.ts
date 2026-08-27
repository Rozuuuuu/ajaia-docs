/**
 * Limits and labels shared by the route handlers and the browser.
 * Kept free of imports so client components can use them without dragging
 * `lib/db.ts` into the browser bundle.
 */

export const DEFAULT_TITLE = "Untitled Document";
export const MAX_TITLE_LENGTH = 255;

/** Guardrail so a runaway paste cannot push an unbounded body into the database. */
export const MAX_CONTENT_LENGTH = 1_000_000;

export const ALLOWED_EXTENSIONS = [".txt", ".md"] as const;
export const MAX_UPLOAD_BYTES = 1_000_000;

/** One source for the limit shown in the UI and quoted in upload errors. */
export const ALLOWED_EXTENSIONS_LABEL = ALLOWED_EXTENSIONS.join(" and ");
