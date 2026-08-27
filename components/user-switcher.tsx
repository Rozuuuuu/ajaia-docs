"use client";

import { useUser } from "@/components/user-provider";
import { buttonStyles } from "@/components/ui";

/**
 * Mocked sign-in: pick which seeded user you are. The choice is kept in
 * localStorage, so a refresh keeps you as the same person.
 *
 * The email is dropped on narrow screens — it is the longest part of the label
 * and the least useful once you know which names are seeded.
 */
export function UserSwitcher() {
  const { users, currentUser, status, error, selectUser, reload } = useUser();

  if (status === "loading") {
    return <span className="text-sm text-muted">Loading…</span>;
  }

  if (status === "error") {
    return (
      <div className="flex min-w-0 items-center gap-2 text-sm">
        <span className="truncate text-danger" title={error ?? undefined}>
          {error ?? "Could not load users."}
        </span>
        <button type="button" onClick={reload} className={buttonStyles.secondary}>
          Retry
        </button>
      </div>
    );
  }

  return (
    <div className="flex min-w-0 items-center gap-2">
      <span className="hidden shrink-0 text-sm text-muted sm:inline">
        Viewing as
      </span>
      <select
        value={currentUser?.id ?? ""}
        onChange={(event) => selectUser(Number(event.target.value))}
        aria-label="Switch user"
        className="tap-target h-9 max-w-[60vw] truncate rounded-lg border border-rule bg-paper px-2.5 text-sm font-medium text-ink shadow-sm hover:border-muted/40 sm:max-w-none"
      >
        {users.map((user) => (
          <option key={user.id} value={user.id}>
            {user.name}
          </option>
        ))}
      </select>
    </div>
  );
}
