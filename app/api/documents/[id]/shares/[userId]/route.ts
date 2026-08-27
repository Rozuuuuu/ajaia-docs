import { parseId, readJson, route } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { parseShareRole } from "@/lib/access";
import { changeShareRole, revokeShare } from "@/lib/shares";

/** Changes one user's role between viewer and editor. Owner only. */
export async function PATCH(
  request: Request,
  ctx: RouteContext<"/api/documents/[id]/shares/[userId]">
) {
  return route(async () => {
    const user = await requireUser(request);
    const { id, userId } = await ctx.params;
    const body = await readJson(request);
    const role = parseShareRole((body as { role?: unknown }).role, "editor");

    await changeShareRole(
      parseId(id, "document id"),
      user.id,
      parseId(userId, "user id"),
      role
    );
    return new Response(null, { status: 204 });
  });
}

/** Revokes one user's access. Owner only. */
export async function DELETE(
  request: Request,
  ctx: RouteContext<"/api/documents/[id]/shares/[userId]">
) {
  return route(async () => {
    const user = await requireUser(request);
    const { id, userId } = await ctx.params;
    await revokeShare(
      parseId(id, "document id"),
      user.id,
      parseId(userId, "user id")
    );
    return new Response(null, { status: 204 });
  });
}
