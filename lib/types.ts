/** Row shapes returned by the queries in `lib/`. Column names match db/schema.sql. */

export interface User {
  id: number;
  email: string;
  name: string;
}

export interface Document {
  id: number;
  title: string;
  content: string;
  owner_id: number;
  /** ISO-8601 strings: `lib/db.ts` normalizes timestamps on the way out. */
  created_at: string;
  updated_at: string;
}

export interface DocumentShare {
  id: number;
  document_id: number;
  shared_with_user_id: number;
  role: ShareRole;
  shared_at: string;
}

/** Documents as they appear in dashboard lists: no content, plus the owner's name. */
export type DocumentSummary = Omit<Document, "content"> & {
  owner_name: string;
  /** Only present for documents in the "Shared with me" list. */
  shared_role?: ShareRole;
};

/** A share joined to the user it was granted to, for the share dialog. */
export interface ShareRecipient {
  share_id: number;
  user_id: number;
  name: string;
  email: string;
  role: ShareRole;
  shared_at: string;
}

/** Roles a share can grant. The owner is implicit and never stored as a share. */
export type ShareRole = "viewer" | "editor";

export type AccessLevel = "owner" | ShareRole | "none";

/** The API only ever hands back a document the caller can actually see. */
export type GrantedAccess = Exclude<AccessLevel, "none">;

/** What `GET /api/documents/[id]` returns: the row plus the caller's permission. */
export interface DocumentWithAccess {
  document: Document;
  access: GrantedAccess;
}
