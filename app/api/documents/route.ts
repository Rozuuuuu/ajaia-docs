import { readJson, route } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { createDocument, listOwned, listSharedWith } from "@/lib/documents";

/** Owned and shared documents, kept as separate lists for the dashboard. */
export async function GET(request: Request) {
  return route(async () => {
    const user = await requireUser(request);
    const [owned, shared] = await Promise.all([
      listOwned(user.id),
      listSharedWith(user.id),
    ]);
    return Response.json({ owned, shared });
  });
}

export async function POST(request: Request) {
  return route(async () => {
    const user = await requireUser(request);
    const body = await readJson(request);
    const title = (body as { title?: unknown } | null)?.title;

    // owner_id comes from the resolved user, never from the request body.
    const document = await createDocument(user.id, { title });
    return Response.json({ document }, { status: 201 });
  });
}
