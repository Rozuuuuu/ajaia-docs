"use client";

import Link from "next/link";
import { buttonStyles } from "@/components/ui";
import type { DocumentSummary } from "@/lib/types";

interface DocumentListProps {
  heading: string;
  caption: string;
  documents: DocumentSummary[];
  emptyMessage: string;
  variant: "owned" | "shared";
  onRename?: (document: DocumentSummary) => void;
  onDelete?: (document: DocumentSummary) => void;
}

const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  });

/**
 * The two sections differ structurally, not just by label: owned documents get
 * management controls, shared ones get the owner's name and the role granted.
 * That is the real difference between them, so it is what the design shows.
 */
export function DocumentList({
  heading,
  caption,
  documents,
  emptyMessage,
  variant,
  onRename,
  onDelete,
}: DocumentListProps) {
  const isOwned = variant === "owned";

  return (
    <section>
      <div className="flex items-baseline gap-2 border-b border-rule pb-2">
        <h2 className="text-sm font-semibold tracking-tight text-ink">
          {heading}
        </h2>
        <span className="rounded-full bg-desk px-1.5 text-xs text-muted">
          {documents.length}
        </span>
      </div>
      <p className="mt-2 text-sm text-muted">{caption}</p>

      {documents.length === 0 ? (
        <p className="mt-4 rounded-lg border border-dashed border-rule px-4 py-8 text-center text-sm text-muted">
          {emptyMessage}
        </p>
      ) : (
        <ul className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {documents.map((document) => (
            <li
              key={document.id}
              className={`group relative flex flex-col rounded-xl border bg-paper p-4 shadow-sm transition-shadow hover:shadow-md ${
                isOwned ? "border-rule" : "border-accent/25"
              }`}
            >
              {!isOwned ? (
                <div className="mb-2 flex flex-wrap items-center gap-1.5">
                  <span className="rounded-full bg-accent-soft px-2 py-0.5 text-[0.7rem] font-medium text-accent">
                    From {document.owner_name}
                  </span>
                  <span className="rounded-full bg-desk px-2 py-0.5 text-[0.7rem] font-medium text-muted">
                    {document.shared_role === "viewer"
                      ? "Can view"
                      : "Can edit"}
                  </span>
                </div>
              ) : null}

              <h3 className="truncate font-serif text-lg text-ink">
                {/* The overlay makes the whole card one big click target. */}
                <Link
                  href={`/documents/${document.id}`}
                  className="after:absolute after:inset-0 hover:underline"
                >
                  {document.title}
                </Link>
              </h3>

              <p className="mt-1 text-xs text-muted">
                Edited {formatDate(document.updated_at)}
              </p>

              {isOwned ? (
                // `relative` lifts these above the card-covering link overlay.
                <div className="relative z-10 mt-3 flex gap-1 border-t border-rule pt-2">
                  <button
                    type="button"
                    onClick={() => onRename?.(document)}
                    className={buttonStyles.quiet}
                  >
                    Rename
                  </button>
                  <button
                    type="button"
                    onClick={() => onDelete?.(document)}
                    className={`${buttonStyles.quiet} hover:bg-danger-soft hover:text-danger`}
                  >
                    Delete
                  </button>
                </div>
              ) : null}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
