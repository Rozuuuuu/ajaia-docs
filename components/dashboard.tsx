"use client";

import { useCallback, useState } from "react";
import { useRouter } from "next/navigation";
import { useApi, useUser } from "@/components/user-provider";
import { useResource } from "@/components/use-resource";
import { useToast } from "@/components/toast";
import { ApiClientError } from "@/lib/api-client";
import { buttonStyles, ErrorNote } from "@/components/ui";
import { DocumentList } from "@/components/document-list";
import { UploadButton } from "@/components/upload-button";
import { RenameDialog } from "@/components/rename-dialog";
import { ConfirmDialog } from "@/components/confirm-dialog";
import type { Document, DocumentSummary } from "@/lib/types";

interface Lists {
  owned: DocumentSummary[];
  shared: DocumentSummary[];
}

/**
 * Keying the loader on the user id means switching users remounts it with a
 * clean slate, so no effect has to reset state to clear the previous user data.
 */
export function Dashboard() {
  const { currentUser, status } = useUser();

  if (status === "loading") {
    return <Centered>Loading…</Centered>;
  }

  if (!currentUser) {
    return <Centered>Pick a user from the switcher above to get started.</Centered>;
  }

  return <DashboardView key={currentUser.id} />;
}

function DashboardView() {
  const router = useRouter();
  const api = useApi();
  const { currentUser } = useUser();
  const { notify } = useToast();

  const fetchLists = useCallback(
    (signal: AbortSignal) => api.get<Lists>("/api/documents", signal),
    [api]
  );
  const {
    data: lists,
    error,
    reload: load,
  } = useResource(fetchLists, "Could not load documents.");
  const [isCreating, setIsCreating] = useState(false);
  const [renaming, setRenaming] = useState<DocumentSummary | null>(null);
  const [deleting, setDeleting] = useState<DocumentSummary | null>(null);

  const handleCreate = async () => {
    setIsCreating(true);
    try {
      const { document } = await api.post<{ document: Document }>(
        "/api/documents"
      );
      router.push(`/documents/${document.id}`);
    } catch (cause) {
      notify(
        cause instanceof ApiClientError ? cause.message : "Could not create the document.",
        "error"
      );
      setIsCreating(false);
    }
  };

  const handleRename = async (title: string) => {
    if (!renaming) return;
    await api.patch(`/api/documents/${renaming.id}`, { title });
    setRenaming(null);
    notify("Document renamed.");
    await load();
  };

  const handleDelete = async () => {
    if (!deleting) return;
    await api.remove(`/api/documents/${deleting.id}`);
    setDeleting(null);
    notify("Document deleted.");
    await load();
  };

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <h1 className="text-2xl font-semibold tracking-tight text-ink">
            Documents
          </h1>
          <p className="mt-1 text-sm text-muted">
            Signed in as {currentUser?.name}. Everything you create here is yours
            until you share it.
          </p>
        </div>
        {/* Both buttons are the same height and sit on one baseline; on a phone
            they stack full-width so they stay thumb-reachable. */}
        <div className="flex shrink-0 flex-col gap-2 sm:flex-row sm:items-center">
          <UploadButton onUploaded={() => load()} />
          <button
            type="button"
            onClick={handleCreate}
            disabled={isCreating}
            className={`${buttonStyles.primary} w-full sm:w-auto`}
          >
            {isCreating ? "Creating…" : "New document"}
          </button>
        </div>
      </div>

      {error ? (
        <div className="mt-6 space-y-3">
          <ErrorNote message={error} />
          <button
            type="button"
            onClick={() => load()}
            className={buttonStyles.secondary}
          >
            Try again
          </button>
        </div>
      ) : null}

      {!lists && !error ? (
        <p className="mt-10 text-sm text-muted">Loading documents…</p>
      ) : null}

      {lists ? (
        <div className="mt-8 space-y-10">
          <DocumentList
            heading="My documents"
            caption="You own these. Only you can rename, delete or share them. Upload imports .txt and .md files."
            documents={lists.owned}
            emptyMessage="Nothing here yet. Create a document or upload a file to start."
            variant="owned"
            onRename={setRenaming}
            onDelete={setDeleting}
          />
          <DocumentList
            heading="Shared with me"
            caption="Other people's documents. Each card shows whether you can edit it or only read it."
            documents={lists.shared}
            emptyMessage="When someone shares a document with you, it lands here."
            variant="shared"
          />
        </div>
      ) : null}

      {renaming ? (
        <RenameDialog
          currentTitle={renaming.title}
          onSubmit={handleRename}
          onClose={() => setRenaming(null)}
        />
      ) : null}

      {deleting ? (
        <ConfirmDialog
          title="Delete this document?"
          description={`“${deleting.title}” and everyone's access to it will be removed. This cannot be undone.`}
          confirmLabel="Delete document"
          onConfirm={handleDelete}
          onClose={() => setDeleting(null)}
        />
      ) : null}
    </div>
  );
}

function Centered({ children }: { children: React.ReactNode }) {
  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-20 text-center text-sm text-muted sm:px-6">
      {children}
    </div>
  );
}
