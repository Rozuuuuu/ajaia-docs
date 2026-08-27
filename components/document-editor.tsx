"use client";

import { useCallback, useState } from "react";
import Link from "next/link";
import { useApi, useUser } from "@/components/user-provider";
import { useResource } from "@/components/use-resource";
import { useToast } from "@/components/toast";
import { buttonStyles } from "@/components/ui";
import { EditorSurface } from "@/components/editor-surface";
import { ShareDialog } from "@/components/share-dialog";
import { htmlToMarkdown, markdownFilename } from "@/lib/export";
import type { DocumentWithAccess } from "@/lib/types";

/**
 * Keying the loader on the user id remounts it when the switcher changes, so
 * losing access on a user switch clears the open document without an effect
 * having to reset state.
 */
export function DocumentEditor({ documentId }: { documentId: number }) {
  const { currentUser, status } = useUser();

  if (status === "loading") {
    return <Notice>Loading…</Notice>;
  }

  if (!currentUser) {
    return <Notice>Pick a user from the switcher above to open this document.</Notice>;
  }

  return <DocumentView key={currentUser.id} documentId={documentId} />;
}

function DocumentView({ documentId }: { documentId: number }) {
  const api = useApi();
  const { notify } = useToast();

  const fetchDocument = useCallback(
    (signal: AbortSignal) =>
      api.get<DocumentWithAccess>(`/api/documents/${documentId}`, signal),
    [api, documentId]
  );
  const { data, error } = useResource(
    fetchDocument,
    "Could not open this document."
  );

  const [titleOverride, setTitleOverride] = useState<string | null>(null);
  const [liveContent, setLiveContent] = useState<string | null>(null);
  const [isSharing, setIsSharing] = useState(false);

  if (error) {
    return (
      <Notice>
        <p className="text-ink">{error}</p>
        <Link href="/" className={`${buttonStyles.secondary} mt-4`}>
          Back to documents
        </Link>
      </Notice>
    );
  }

  if (!data) {
    return <Notice>Opening document…</Notice>;
  }

  const { access } = data;
  const title = titleOverride ?? data.document.title;
  const document = { ...data.document, title };

  /**
   * Exporting happens in the browser from the text already on screen, so it
   * reflects unsaved edits and needs no round trip.
   */
  const handleExport = () => {
    const markdown = htmlToMarkdown(liveContent ?? document.content);
    const blob = new Blob([markdown], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = window.document.createElement("a");
    link.href = url;
    link.download = markdownFilename(title);
    window.document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    notify(`Exported ${markdownFilename(title)}.`);
  };

  return (
    <>
      <EditorSurface
        key={document.id}
        document={document}
        access={access}
        onTitleChange={setTitleOverride}
        onContentChange={setLiveContent}
        leading={
          <Link
            href="/"
            className="tap-target inline-flex min-w-0 items-center gap-1.5 rounded-md text-sm text-muted hover:text-ink"
          >
            <span aria-hidden="true">←</span>
            <span className="truncate">All documents</span>
          </Link>
        }
        actions={
          <>
            <button
              type="button"
              onClick={handleExport}
              title="Download this document as Markdown"
              className={buttonStyles.secondary}
            >
              Export
            </button>
            {access === "owner" ? (
              <button
                type="button"
                onClick={() => setIsSharing(true)}
                className={buttonStyles.primary}
              >
                Share
              </button>
            ) : null}
          </>
        }
      />

      {isSharing ? (
        <ShareDialog
          documentId={document.id}
          documentTitle={title}
          onClose={() => setIsSharing(false)}
        />
      ) : null}
    </>
  );
}

function Notice({ children }: { children: React.ReactNode }) {
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col items-center px-4 py-20 text-center text-sm text-muted sm:px-6">
      {children}
    </div>
  );
}
