"use client";

import { useCallback, useState } from "react";
import { Modal } from "@/components/modal";
import { useApi, useUser } from "@/components/user-provider";
import { useResource } from "@/components/use-resource";
import { useToast } from "@/components/toast";
import { buttonStyles, ErrorNote, inputStyles } from "@/components/ui";
import type { ShareRecipient, ShareRole } from "@/lib/types";

interface ShareDialogProps {
  documentId: number;
  documentTitle: string;
  onClose: () => void;
}

const ROLE_LABEL: Record<ShareRole, string> = {
  editor: "Can edit",
  viewer: "Can view",
};

export function ShareDialog({
  documentId,
  documentTitle,
  onClose,
}: ShareDialogProps) {
  const api = useApi();
  const { users, currentUser } = useUser();
  const { notify } = useToast();

  const fetchRecipients = useCallback(
    (signal: AbortSignal) =>
      api
        .get<{ recipients: ShareRecipient[] }>(
          `/api/documents/${documentId}/shares`,
          signal
        )
        .then((payload) => payload.recipients),
    [api, documentId]
  );
  const {
    data: recipients,
    error: loadError,
    reload: load,
  } = useResource(fetchRecipients, "Could not load who has access.");

  const [chosenEmail, setChosenEmail] = useState<string | null>(null);
  const [role, setRole] = useState<ShareRole>("editor");
  const [error, setError] = useState<string | null>(null);
  const [isSharing, setIsSharing] = useState(false);

  // You cannot share with yourself, and re-sharing with someone is a no-op.
  const alreadyShared = new Set(recipients?.map((r) => r.user_id) ?? []);
  const candidates = users.filter(
    (user) => user.id !== currentUser?.id && !alreadyShared.has(user.id)
  );

  // Derived rather than stored, so the selection cannot go stale when the
  // candidate list changes after a share or a revoke.
  const email =
    chosenEmail && candidates.some((user) => user.email === chosenEmail)
      ? chosenEmail
      : (candidates[0]?.email ?? "");

  const handleShare = async (event: React.FormEvent) => {
    event.preventDefault();
    setIsSharing(true);
    setError(null);
    try {
      await api.post(`/api/documents/${documentId}/shares`, { email, role });
      setChosenEmail(null);
      notify("Access granted.");
      await load();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not share it.");
    } finally {
      setIsSharing(false);
    }
  };

  const handleRoleChange = async (
    recipient: ShareRecipient,
    nextRole: ShareRole
  ) => {
    setError(null);
    try {
      await api.patch(
        `/api/documents/${documentId}/shares/${recipient.user_id}`,
        { role: nextRole }
      );
      notify(`${recipient.name} can now ${nextRole === "editor" ? "edit" : "view"}.`);
      await load();
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : "Could not change that role."
      );
    }
  };

  const handleRevoke = async (recipient: ShareRecipient) => {
    setError(null);
    try {
      await api.remove(
        `/api/documents/${documentId}/shares/${recipient.user_id}`
      );
      notify(`Removed ${recipient.name}'s access.`);
      await load();
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : "Could not revoke access."
      );
    }
  };

  return (
    <Modal
      title="Share document"
      description={`Give someone else access to “${documentTitle}”. Only you can rename, delete or re-share it.`}
      onClose={onClose}
    >
      <div className="space-y-4">
        <form onSubmit={handleShare} className="space-y-2">
          <div className="flex gap-2">
            <select
              value={email}
              onChange={(event) => setChosenEmail(event.target.value)}
              disabled={candidates.length === 0}
              aria-label="Person to share with"
              className={inputStyles}
            >
              {candidates.length === 0 ? (
                <option value="">Everyone already has access</option>
              ) : (
                candidates.map((user) => (
                  <option key={user.id} value={user.email}>
                    {user.name} ({user.email})
                  </option>
                ))
              )}
            </select>
            <select
              value={role}
              onChange={(event) => setRole(event.target.value as ShareRole)}
              disabled={candidates.length === 0}
              aria-label="Access level"
              className={`${inputStyles} w-auto shrink-0`}
            >
              <option value="editor">{ROLE_LABEL.editor}</option>
              <option value="viewer">{ROLE_LABEL.viewer}</option>
            </select>
          </div>
          <button
            type="submit"
            disabled={isSharing || candidates.length === 0}
            className={`${buttonStyles.primary} w-full`}
          >
            {isSharing ? "Sharing…" : "Share document"}
          </button>
        </form>

        <ErrorNote message={error ?? loadError} />

        <div>
          <h3 className="text-xs font-semibold tracking-wide text-muted uppercase">
            Has access
          </h3>
          {recipients === null ? (
            <p className="mt-2 text-sm text-muted">Loading…</p>
          ) : recipients.length === 0 ? (
            <p className="mt-2 text-sm text-muted">Only you, for now.</p>
          ) : (
            <ul className="mt-2 divide-y divide-rule border-t border-rule">
              {recipients.map((recipient) => (
                <li
                  key={recipient.share_id}
                  className="flex items-center justify-between gap-2 py-2.5"
                >
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm text-ink">
                      {recipient.name}
                    </span>
                    <span className="block truncate text-xs text-muted">
                      {recipient.email}
                    </span>
                  </span>
                  {/* Changing a role and removing access sit together, because
                      they are the two things an owner does from this list. */}
                  <select
                    value={recipient.role}
                    onChange={(event) =>
                      handleRoleChange(
                        recipient,
                        event.target.value as ShareRole
                      )
                    }
                    aria-label={`Access level for ${recipient.name}`}
                    className="h-8 shrink-0 rounded-md border border-rule bg-paper px-1.5 text-xs text-ink"
                  >
                    <option value="editor">{ROLE_LABEL.editor}</option>
                    <option value="viewer">{ROLE_LABEL.viewer}</option>
                  </select>
                  <button
                    type="button"
                    onClick={() => handleRevoke(recipient)}
                    title={`Remove ${recipient.name}'s access`}
                    className={`${buttonStyles.quiet} shrink-0 hover:bg-danger-soft hover:text-danger`}
                  >
                    Remove
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="flex justify-end">
          <button type="button" onClick={onClose} className={buttonStyles.secondary}>
            Done
          </button>
        </div>
      </div>
    </Modal>
  );
}
