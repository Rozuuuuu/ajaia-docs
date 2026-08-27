/** Data access for documents. Every query resolves permissions from the database. */
import { one, rows, sql } from "@/lib/db";
import { accessLevel, assertCanEdit, assertCanManage } from "@/lib/access";
import type { ShareRole } from "@/lib/types";
import { badRequest, notFound } from "@/lib/api";
import type { Document, DocumentSummary, GrantedAccess } from "@/lib/types";
import { DEFAULT_TITLE, MAX_TITLE_LENGTH } from "@/lib/constants";


/**
 * Titles are optional on create and on upload, so an absent or blank one falls
 * back to the same default the database column uses.
 */
export function normalizeTitle(raw: unknown): string {
  if (raw === undefined || raw === null) return DEFAULT_TITLE;
  if (typeof raw !== "string") {
    throw badRequest("title must be a string.");
  }
  const trimmed = raw.trim();
  if (trimmed.length === 0) return DEFAULT_TITLE;
  if (trimmed.length > MAX_TITLE_LENGTH) {
    throw badRequest(`title must be ${MAX_TITLE_LENGTH} characters or fewer.`);
  }
  return trimmed;
}

export async function createDocument(
  ownerId: number,
  input: { title?: unknown; content?: string }
): Promise<Document> {
  const title = normalizeTitle(input.title);
  const content = input.content ?? "";

  const document = await one<Document>(
    sql`INSERT INTO documents (title, content, owner_id)
        VALUES (${title}, ${content}, ${ownerId})
        RETURNING *`
  );
  if (!document) {
    throw new Error("Insert returned no row");
  }
  return document;
}

export function listOwned(userId: number): Promise<DocumentSummary[]> {
  return rows<DocumentSummary>(
    sql`SELECT d.id, d.title, d.owner_id, d.created_at, d.updated_at,
               u.name AS owner_name
        FROM documents d
        JOIN users u ON u.id = d.owner_id
        WHERE d.owner_id = ${userId}
        ORDER BY d.updated_at DESC`
  );
}

export function listSharedWith(userId: number): Promise<DocumentSummary[]> {
  return rows<DocumentSummary>(
    sql`SELECT d.id, d.title, d.owner_id, d.created_at, d.updated_at,
               u.name AS owner_name, s.role AS shared_role
        FROM documents d
        JOIN document_shares s ON s.document_id = d.id
        JOIN users u ON u.id = d.owner_id
        WHERE s.shared_with_user_id = ${userId}
        ORDER BY d.updated_at DESC`
  );
}

/**
 * Loads a document together with the caller's permission on it, in one query.
 * Returns 404 both when the document is absent and when the caller has no
 * access, so ids cannot be probed.
 */
export async function getDocumentForUser(
  documentId: number,
  userId: number
): Promise<{ document: Document; access: GrantedAccess }> {
  const record = await one<Document & { shared_role: ShareRole | null }>(
    sql`SELECT d.*,
               (
                 SELECT s.role FROM document_shares s
                 WHERE s.document_id = d.id AND s.shared_with_user_id = ${userId}
               ) AS shared_role
        FROM documents d
        WHERE d.id = ${documentId}`
  );
  if (!record) {
    throw notFound("Document not found.");
  }

  const { shared_role, ...document } = record;
  const access = accessLevel(document, userId, shared_role);
  if (access === "none") {
    throw notFound("Document not found.");
  }
  return { document, access };
}

export async function renameDocument(
  documentId: number,
  userId: number,
  title: string
): Promise<Document> {
  const { access } = await getDocumentForUser(documentId, userId);
  assertCanManage(access, "rename");

  const updated = await one<Document>(
    sql`UPDATE documents
        SET title = ${title}, updated_at = NOW()
        WHERE id = ${documentId}
        RETURNING *`
  );
  if (!updated) throw notFound("Document not found.");
  return updated;
}

export async function updateContent(
  documentId: number,
  userId: number,
  content: string
): Promise<Document> {
  const { access } = await getDocumentForUser(documentId, userId);
  assertCanEdit(access);

  const updated = await one<Document>(
    sql`UPDATE documents
        SET content = ${content}, updated_at = NOW()
        WHERE id = ${documentId}
        RETURNING *`
  );
  if (!updated) throw notFound("Document not found.");
  return updated;
}

export async function deleteDocument(
  documentId: number,
  userId: number
): Promise<void> {
  const { access } = await getDocumentForUser(documentId, userId);
  assertCanManage(access, "delete");
  // document_shares rows go with it via ON DELETE CASCADE.
  await sql`DELETE FROM documents WHERE id = ${documentId}`;
}
