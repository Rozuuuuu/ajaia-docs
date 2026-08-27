"use client";

import { useState } from "react";
import { Modal } from "@/components/modal";
import { buttonStyles, ErrorNote } from "@/components/ui";

interface ConfirmDialogProps {
  title: string;
  description: string;
  confirmLabel: string;
  onConfirm: () => Promise<void>;
  onClose: () => void;
}

export function ConfirmDialog({
  title,
  description,
  confirmLabel,
  onConfirm,
  onClose,
}: ConfirmDialogProps) {
  const [error, setError] = useState<string | null>(null);
  const [isWorking, setIsWorking] = useState(false);

  const handleConfirm = async () => {
    setIsWorking(true);
    setError(null);
    try {
      await onConfirm();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "That did not work.");
      setIsWorking(false);
    }
  };

  return (
    <Modal title={title} description={description} onClose={onClose}>
      <div className="space-y-3">
        <ErrorNote message={error} />
        <div className="flex justify-end gap-2">
          <button type="button" onClick={onClose} className={buttonStyles.secondary}>
            Keep it
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            disabled={isWorking}
            className={buttonStyles.danger}
          >
            {isWorking ? "Working…" : confirmLabel}
          </button>
        </div>
      </div>
    </Modal>
  );
}
