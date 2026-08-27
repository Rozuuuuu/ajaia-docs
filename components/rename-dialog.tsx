"use client";

import { useState } from "react";
import { Modal } from "@/components/modal";
import { buttonStyles, ErrorNote, inputStyles } from "@/components/ui";
import { MAX_TITLE_LENGTH } from "@/lib/constants";

interface RenameDialogProps {
  currentTitle: string;
  onSubmit: (title: string) => Promise<void>;
  onClose: () => void;
}

export function RenameDialog({
  currentTitle,
  onSubmit,
  onClose,
}: RenameDialogProps) {
  const [title, setTitle] = useState(currentTitle);
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (title.trim().length === 0) {
      setError("Give the document a name.");
      return;
    }
    setIsSaving(true);
    setError(null);
    try {
      await onSubmit(title.trim());
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not rename it.");
      setIsSaving(false);
    }
  };

  return (
    <Modal title="Rename document" onClose={onClose}>
      <form onSubmit={handleSubmit} className="space-y-3">
        <input
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          maxLength={MAX_TITLE_LENGTH}
          aria-label="Document name"
          className={inputStyles}
        />
        <ErrorNote message={error} />
        <div className="flex justify-end gap-2">
          <button type="button" onClick={onClose} className={buttonStyles.secondary}>
            Cancel
          </button>
          <button type="submit" disabled={isSaving} className={buttonStyles.primary}>
            {isSaving ? "Saving…" : "Save name"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
