import { badRequest, hasField, parseId, readJson, requireString, requireText, route } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { MAX_CONTENT_LENGTH, MAX_TITLE_LENGTH } from "@/lib/constants";
import {
  deleteDocument,
  getDocumentForUser,
  renameDocument,
  updateContent,
} from "@/lib/documents";

export async function GET(
  request: Request,
  ctx: RouteContext<"/api/documents/[id]">
) {
  return route(async () => {
    const user = await requireUser(request);
    const { id } = await ctx.params;
    const result = await getDocumentForUser(parseId(id, "document id"), user.id);
    return Response.json(result);
  });
}

/** Renames (owner only) and/or saves content (owner or shared user). */
export async function PATCH(
  request: Request,
  ctx: RouteContext<"/api/documents/[id]">
) {
  return route(async () => {
    const user = await requireUser(request);
    const { id } = await ctx.params;
    const documentId = parseId(id, "document id");
    const body = await readJson(request);

    const wantsRename = hasField(body, "title");
    const wantsContent = hasField(body, "content");
    if (!wantsRename && !wantsContent) {
      throw badRequest("Provide a title or content to update.");
    }

    // Each field is authorized on its own: renaming is owner-only, editing is not.
    let document;
    if (wantsRename) {
      const title = requireString(body, "title", { maxLength: MAX_TITLE_LENGTH });
      document = await renameDocument(documentId, user.id, title);
    }
    if (wantsContent) {
      const content = requireText(body, "content", {
        maxLength: MAX_CONTENT_LENGTH,
      });
      document = await updateContent(documentId, user.id, content);
    }

    return Response.json({ document });
  });
}

export async function DELETE(
  request: Request,
  ctx: RouteContext<"/api/documents/[id]">
) {
  return route(async () => {
    const user = await requireUser(request);
    const { id } = await ctx.params;
    await deleteDocument(parseId(id, "document id"), user.id);
    return new Response(null, { status: 204 });
  });
}
