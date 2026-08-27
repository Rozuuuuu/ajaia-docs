/** Data access for sharing. Ownership is re-checked against the database every time. */
import { one, rows, sql } from "@/lib/db";
import { assertCanManage, assertCanShareWith } from "@/lib/access";
import { conflict, notFound } from "@/lib/api";
import { getDocumentForUser } from "@/lib/documents";
import type { ShareRecipient, ShareRole, User } from "@/lib/types";

export async function listRecipients(
  documentId: number,
  actorId: number
): Promise<ShareRecipient[]> {
  const { access } = await getDocumentForUser(documentId, actorId);
  assertCanManage(access, "see who it is shared with");

  return rows<ShareRecipient>(
    sql`SELECT s.id AS share_id, u.id AS user_id, u.name, u.email, s.role, s.shared_at
        FROM document_shares s
        JOIN users u ON u.id = s.shared_with_user_id
        WHERE s.document_id = ${documentId}
        ORDER BY u.name`
  );
}

export async function shareWithEmail(
  documentId: number,
  actor: User,
  email: string,
  role: ShareRole
): Promise<ShareRecipient> {
  const { access } = await getDocumentForUser(documentId, actor.id);

  const target = await one<User>(
    sql`SELECT id, email, name FROM users WHERE LOWER(email) = LOWER(${email})`
  );
  if (!target) {
    throw notFound(`No user found with the email ${email}.`);
  }

  // Throws if the actor is not the owner, or is targeting themselves.
  assertCanShareWith(access, actor.id, target.id);

  // The UNIQUE(document_id, shared_with_user_id) constraint is the source of
  // truth for duplicates, so two simultaneous shares cannot both succeed.
  const share = await one<{ id: number; shared_at: string }>(
    sql`INSERT INTO document_shares (document_id, shared_with_user_id, role)
        VALUES (${documentId}, ${target.id}, ${role})
        ON CONFLICT (document_id, shared_with_user_id) DO NOTHING
        RETURNING id, shared_at`
  );
  if (!share) {
    throw conflict(`This document is already shared with ${target.name}.`);
  }

  return {
    share_id: share.id,
    user_id: target.id,
    name: target.name,
    email: target.email,
    role,
    shared_at: share.shared_at,
  };
}

/** Promotes a viewer to editor, or demotes an editor to viewer. */
export async function changeShareRole(
  documentId: number,
  actorId: number,
  targetUserId: number,
  role: ShareRole
): Promise<void> {
  const { access } = await getDocumentForUser(documentId, actorId);
  assertCanManage(access, "change who can edit it");

  const updated = await one<{ id: number }>(
    sql`UPDATE document_shares SET role = ${role}
        WHERE document_id = ${documentId} AND shared_with_user_id = ${targetUserId}
        RETURNING id`
  );
  if (!updated) {
    throw notFound("That user does not have access to this document.");
  }
}

export async function revokeShare(
  documentId: number,
  actorId: number,
  targetUserId: number
): Promise<void> {
  const { access } = await getDocumentForUser(documentId, actorId);
  assertCanManage(access, "revoke access to");

  const removed = await one<{ id: number }>(
    sql`DELETE FROM document_shares
        WHERE document_id = ${documentId} AND shared_with_user_id = ${targetUserId}
        RETURNING id`
  );
  if (!removed) {
    throw notFound("That user does not have access to this document.");
  }
}
