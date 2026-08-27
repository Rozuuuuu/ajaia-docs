/**
 * Authorization rules, kept free of database calls so they can be read and
 * tested on their own.
 *
 * The permission model:
 *   owner  - read, edit, rename, delete, share and revoke
 *   editor - shared with edit rights; read and change the content
 *   viewer - shared read-only; open it, change nothing
 *   none   - no access at all
 *
 * Absence of access is reported as 404 rather than 403 so a user cannot probe
 * for which document ids exist. 403 is reserved for the case where the caller
 * legitimately sees the document but lacks permission for that one action.
 */
import { badRequest, forbidden, notFound } from "@/lib/api";
import type { AccessLevel, Document, ShareRole } from "@/lib/types";

export const SHARE_ROLES: ShareRole[] = ["viewer", "editor"];

export function isShareRole(value: unknown): value is ShareRole {
  return typeof value === "string" && SHARE_ROLES.includes(value as ShareRole);
}

export function accessLevel(
  document: Pick<Document, "owner_id">,
  userId: number,
  sharedRole: ShareRole | null
): AccessLevel {
  // Ownership wins even if a stale share row also names the owner.
  if (document.owner_id === userId) return "owner";
  return sharedRole ?? "none";
}

/** Opening a document: everyone except a stranger. */
export function assertCanView(level: AccessLevel): void {
  if (level === "none") {
    throw notFound("Document not found.");
  }
}

/** Changing the content: owners and editors, but not viewers. */
export function assertCanEdit(level: AccessLevel): void {
  assertCanView(level);
  if (level === "viewer") {
    throw forbidden("You have read-only access to this document.");
  }
}

/** Renaming, deleting, sharing and revoking: owner only. */
export function assertCanManage(level: AccessLevel, action: string): void {
  assertCanView(level);
  if (level !== "owner") {
    throw forbidden(`Only the document owner can ${action}.`);
  }
}

/**
 * Rules for adding a share. Duplicate shares are caught by the unique
 * constraint in the database; self-sharing is the one case it cannot express.
 * Because only an owner clears `assertCanManage`, the actor is the owner by the
 * time the second check runs.
 */
export function assertCanShareWith(
  level: AccessLevel,
  actorId: number,
  targetId: number
): void {
  assertCanManage(level, "share it");
  if (targetId === actorId) {
    throw badRequest("You already own this document; you cannot share it with yourself.");
  }
}

/** Validates a role coming from a request body. */
export function parseShareRole(value: unknown, fallback: ShareRole): ShareRole {
  if (value === undefined || value === null) return fallback;
  if (!isShareRole(value)) {
    throw badRequest(`role must be one of: ${SHARE_ROLES.join(", ")}.`);
  }
  return value;
}
