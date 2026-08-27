"use client";

import { useRef, useState } from "react";
import { useApi } from "@/components/user-provider";
import { useToast } from "@/components/toast";
import { buttonStyles } from "@/components/ui";
import { ALLOWED_EXTENSIONS, ALLOWED_EXTENSIONS_LABEL } from "@/lib/constants";
import type { Document } from "@/lib/types";

/**
 * Uploads a text file as a new document.
 *
 * The accepted formats are named in the tooltip and repeated in the section
 * caption, so the limit is stated without a second line of text under the
 * button throwing the row out of alignment. The server rejects anything else
 * regardless of what the file picker allows through.
 */
export function UploadButton({ onUploaded }: { onUploaded: () => void }) {
  const api = useApi();
  const { notify } = useToast();
  const inputRef = useRef<HTMLInputElement>(null);
  const [isUploading, setIsUploading] = useState(false);

  const handleFile = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    // Reset immediately so picking the same file twice still fires a change.
    event.target.value = "";
    if (!file) return;

    setIsUploading(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const { document } = await api.upload<{ document: Document }>(
        "/api/documents/upload",
        formData
      );
      notify(`Imported “${document.title}”.`);
      onUploaded();
    } catch (cause) {
      notify(
        cause instanceof Error ? cause.message : "Could not upload that file.",
        "error"
      );
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <>
      <input
        ref={inputRef}
        type="file"
        accept={ALLOWED_EXTENSIONS.join(",")}
        onChange={handleFile}
        className="sr-only"
        tabIndex={-1}
        aria-hidden="true"
      />
      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        disabled={isUploading}
        title={`Import a ${ALLOWED_EXTENSIONS_LABEL} file as a new document`}
        className={`${buttonStyles.secondary} w-full sm:w-auto`}
      >
        {isUploading ? "Uploading…" : "Upload file"}
      </button>
    </>
  );
}
