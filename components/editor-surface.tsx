"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { EditorContent, useEditor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { Placeholder } from "@tiptap/extensions";
import { EditorToolbar } from "@/components/editor-toolbar";
import { SaveIndicator, type SaveState } from "@/components/save-indicator";
import { useApi } from "@/components/user-provider";
import { useToast } from "@/components/toast";
import type { Document, GrantedAccess } from "@/lib/types";

/** Long enough to batch a burst of typing, short enough to feel automatic. */
const AUTOSAVE_DELAY_MS = 2000;

interface EditorSurfaceProps {
  document: Document;
  access: GrantedAccess;
  onTitleChange: (title: string) => void;
  /** Rendered on the right of the document bar, e.g. Export and Share. */
  actions?: React.ReactNode;
  /** Rendered on the left of the document bar, e.g. the back link. */
  leading?: React.ReactNode;
  /** Kept current so the export action always sees the latest text. */
  onContentChange?: (html: string) => void;
}

export function EditorSurface({
  document: initialDocument,
  access,
  onTitleChange,
  actions,
  leading,
  onContentChange,
}: EditorSurfaceProps) {
  const api = useApi();
  const { notify } = useToast();
  const [saveState, setSaveState] = useState<SaveState>("saved");

  const timerRef = useRef<number | null>(null);
  const pendingRef = useRef<string | null>(null);
  const documentId = initialDocument.id;
  const canEdit = access === "owner" || access === "editor";

  const save = useCallback(
    async (content: string) => {
      setSaveState("saving");
      try {
        await api.patch(`/api/documents/${documentId}`, { content });
        // Only report "saved" if nothing new arrived while the request was out.
        setSaveState(pendingRef.current === null ? "saved" : "unsaved");
      } catch (cause) {
        setSaveState("error");
        notify(
          cause instanceof Error ? cause.message : "Could not save your changes.",
          "error"
        );
      }
    },
    [api, documentId, notify]
  );

  const scheduleSave = useCallback(
    (content: string) => {
      pendingRef.current = content;
      setSaveState("unsaved");
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
      timerRef.current = window.setTimeout(() => {
        const next = pendingRef.current;
        pendingRef.current = null;
        if (next !== null) save(next);
      }, AUTOSAVE_DELAY_MS);
    },
    [save]
  );

  const editor = useEditor({
    // The server renders this page's shell; the editor mounts on the client only.
    immediatelyRender: false,
    editable: canEdit,
    extensions: [
      StarterKit,
      Placeholder.configure({
        placeholder: canEdit ? "Start writing…" : "This document is empty.",
      }),
    ],
    content: initialDocument.content,
    editorProps: {
      attributes: { class: "prose-page min-h-[55vh]" },
    },
    onUpdate: ({ editor: instance }) => {
      const html = instance.getHTML();
      onContentChange?.(html);
      scheduleSave(html);
    },
  });

  // Don't lose the last couple of seconds of typing when leaving the page.
  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
      const unsaved = pendingRef.current;
      pendingRef.current = null;
      if (unsaved !== null) void save(unsaved);
    };
  }, [save]);

  return (
    <>
      <div className="sticky top-14 z-20 border-b border-rule bg-paper/95 backdrop-blur">
        <div className="mx-auto w-full max-w-3xl px-4 sm:px-6">
          {/* Navigation and document-level actions sit above the formatting
              controls, so the toolbar reads as belonging to the text. */}
          <div className="flex h-11 items-center justify-between gap-3">
            {leading}
            <div className="flex shrink-0 items-center gap-2">
              {canEdit ? <SaveIndicator state={saveState} /> : <ReadOnlyBadge />}
              {actions}
            </div>
          </div>
          {canEdit && editor ? (
            <div className="border-t border-rule/70 py-1.5">
              <EditorToolbar editor={editor} />
            </div>
          ) : null}
        </div>
      </div>

      <div className="mx-auto w-full max-w-3xl px-4 py-6 sm:px-6 sm:py-8">
        <DocumentTitle
          documentId={documentId}
          title={initialDocument.title}
          canRename={access === "owner"}
          onRenamed={onTitleChange}
        />
        <div className="mt-4 rounded-xl border border-rule bg-paper px-5 py-7 shadow-sm sm:px-10 sm:py-12">
          <EditorContent editor={editor} />
        </div>
      </div>
    </>
  );
}

function ReadOnlyBadge() {
  return (
    <span className="rounded-full bg-desk px-2.5 py-1 text-xs font-medium text-muted">
      Read-only
    </span>
  );
}

/** Owners rename in place; everyone else sees the title as text. */
function DocumentTitle({
  documentId,
  title,
  canRename,
  onRenamed,
}: {
  documentId: number;
  title: string;
  canRename: boolean;
  onRenamed: (title: string) => void;
}) {
  const api = useApi();
  const { notify } = useToast();
  const [draft, setDraft] = useState(title);

  if (!canRename) {
    return (
      <h1 className="font-serif text-2xl tracking-tight text-ink sm:text-3xl">
        {title}
      </h1>
    );
  }

  const commit = async () => {
    const next = draft.trim();
    if (next === title) return;
    if (next.length === 0) {
      setDraft(title);
      return;
    }
    try {
      await api.patch(`/api/documents/${documentId}`, { title: next });
      onRenamed(next);
      notify("Document renamed.");
    } catch (cause) {
      setDraft(title);
      notify(
        cause instanceof Error ? cause.message : "Could not rename it.",
        "error"
      );
    }
  };

  return (
    <input
      value={draft}
      onChange={(event) => setDraft(event.target.value)}
      onBlur={commit}
      onKeyDown={(event) => {
        if (event.key === "Enter") event.currentTarget.blur();
        if (event.key === "Escape") {
          setDraft(title);
          event.currentTarget.blur();
        }
      }}
      aria-label="Document name"
      title="Click to rename"
      className="w-full rounded-md border border-transparent bg-transparent px-2 py-1 font-serif text-2xl tracking-tight text-ink hover:border-rule focus:border-accent focus:outline-none sm:text-3xl"
    />
  );
}
