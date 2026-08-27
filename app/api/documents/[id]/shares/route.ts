import { parseId, readJson, requireString, route } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { parseShareRole } from "@/lib/access";
import { listRecipients, shareWithEmail } from "@/lib/shares";

/** Who this document is shared with, and at what role. Owner only. */
export async function GET(
  request: Request,
  ctx: RouteContext<"/api/documents/[id]/shares">
) {
  return route(async () => {
    const user = await requireUser(request);
    const { id } = await ctx.params;
    const recipients = await listRecipients(
      parseId(id, "document id"),
      user.id
    );
    return Response.json({ recipients });
  });
}

export async function POST(
  request: Request,
  ctx: RouteContext<"/api/documents/[id]/shares">
) {
  return route(async () => {
    const user = await requireUser(request);
    const { id } = await ctx.params;
    const body = await readJson(request);
    const email = requireString(body, "email", { maxLength: 255 });
    // Sharing without naming a role grants edit access, matching the old behaviour.
    const role = parseShareRole((body as { role?: unknown }).role, "editor");

    const recipient = await shareWithEmail(
      parseId(id, "document id"),
      user,
      email,
      role
    );
    return Response.json({ recipient }, { status: 201 });
  });
}
