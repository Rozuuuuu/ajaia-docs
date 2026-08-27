import { rows, sql } from "@/lib/db";
import { route } from "@/lib/api";
import type { User } from "@/lib/types";

/** The seeded users, for the switcher and the share dialog. */
export async function GET() {
  return route(async () => {
    const users = await rows<User>(
      sql`SELECT id, email, name FROM users ORDER BY id`
    );
    return Response.json({ users });
  });
}
