"use client";

/** Shared button and field styles, so every surface matches without repetition. */

const base =
  "tap-target inline-flex items-center justify-center gap-1.5 rounded-lg text-sm font-medium whitespace-nowrap transition-colors disabled:cursor-not-allowed disabled:opacity-55";

/** All variants share a height so buttons sitting side by side line up. */
const sized = `${base} h-9 px-3.5`;

export const buttonStyles = {
  primary: `${sized} bg-accent text-white hover:bg-accent/90`,
  secondary: `${sized} border border-rule bg-paper text-ink hover:bg-desk`,
  danger: `${sized} bg-danger text-white hover:bg-danger/90`,
  /** Low-emphasis actions inside cards and rows. */
  quiet: `${base} h-8 px-2.5 text-muted hover:bg-desk hover:text-ink`,
};

export const inputStyles =
  "h-9 w-full rounded-lg border border-rule bg-paper px-3 text-sm text-ink placeholder:text-muted/70 focus:border-accent focus:outline-none";

export function ErrorNote({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <p className="rounded-lg border border-danger/25 bg-danger-soft px-3 py-2 text-sm text-danger">
      {message}
    </p>
  );
}

/**
 * Mac shows ⌘, everything else shows Ctrl. Read once on the client so the
 * shortcut hints in tooltips match the keyboard the reader actually has.
 */
export function modifierKey(): string {
  if (typeof navigator === "undefined") return "Ctrl";
  const platform =
    (navigator as { userAgentData?: { platform?: string } }).userAgentData
      ?.platform ?? navigator.platform;
  return /mac|iphone|ipad|ipod/i.test(platform) ? "⌘" : "Ctrl";
}
