import { one, sql } from "@/lib/db";
import { unauthorized } from "@/lib/api";
import type { User } from "@/lib/types";
import { USER_HEADER } from "@/lib/auth-header";

export { USER_HEADER };

/**
 * Mocked auth. The client names which seeded user it is acting as via this
 * header; there are no passwords and no sessions, which is a deliberate scope
 * decision for this exercise.
 *
 * The trust boundary that still matters: this header only ever answers "who is
 * asking". It never answers "what may they do". Routes resolve the caller
 * against the database here, then check ownership against the database too, so
 * a request can never grant itself access by claiming an `owner_id` in its
 * body. Swapping this function for a real session lookup is the only change a
 * real auth system would need.
 */
export async function requireUser(request: Request): Promise<User> {
  const raw = request.headers.get(USER_HEADER);
  if (!raw) {
    throw unauthorized("No user selected. Pick a user from the switcher.");
  }

  const id = Number(raw);
  if (!Number.isInteger(id) || id <= 0) {
    throw unauthorized("Invalid user.");
  }

  const user = await one<User>(
    sql`SELECT id, email, name FROM users WHERE id = ${id}`
  );
  if (!user) {
    throw unauthorized("Unknown user.");
  }
  return user;
}
