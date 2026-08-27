"use client";

export type SaveState = "saved" | "unsaved" | "saving" | "error";

const copy: Record<SaveState, { label: string; className: string }> = {
  saved: { label: "Saved", className: "text-muted" },
  unsaved: { label: "Unsaved changes", className: "text-muted" },
  saving: { label: "Saving…", className: "text-accent" },
  error: { label: "Not saved — retrying on your next edit", className: "text-danger" },
};

export function SaveIndicator({ state }: { state: SaveState }) {
  const { label, className } = copy[state];
  return (
    <span
      className={`shrink-0 text-xs ${className}`}
      role="status"
      aria-live="polite"
    >
      {label}
    </span>
  );
}
