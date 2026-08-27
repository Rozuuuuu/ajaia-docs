# Architecture note

**Ajaia Docs** — a collaborative document editor built for a 4–6 hour timebox.

This note covers what I prioritized, what I deliberately cut, and the decisions
I would defend in review.

---

## Stack

| Layer      | Choice                              | Why |
| ---------- | ----------------------------------- | --- |
| Framework  | Next.js 16 (App Router, TypeScript) | One deployable unit for UI and API; Route Handlers keep the backend beside the frontend. |
| Database   | Neon Postgres (`@neondatabase/serverless`) | Relational data with real foreign keys and unique constraints. Connects over HTTP, so it suits serverless functions with no pooling layer. |
| Editor     | Tiptap 3                            | Gives a correct contenteditable model — selection, undo, list nesting — which is the part of an editor that is expensive to get right. |
| Styling    | Tailwind v4                         | Fast iteration without a parallel CSS file to maintain. |
| Tests      | Vitest                              | Near-zero config, fast enough to run on every change. |

---

## What I prioritized

**1. Authorization correctness above everything else.**

Sharing is the feature where a shortcut becomes a security bug, so it got the
most care and nearly all the test coverage. Three rules drive the design:

- **The client never says who it is.** Requests carry an `x-user-id` header, but
  that header only answers _who is asking_ — never _what they may do_. It is
  resolved against the `users` table on every request, and every permission is
  then re-derived from the database. A request cannot grant itself access by
  putting an `owner_id` in its body; `createDocument` takes the owner as an
  argument and there is a test asserting a smuggled `owner_id` is ignored.
- **Missing access is a 404, not a 403.** A stranger probing `/api/documents/41`
  and `/api/documents/42` learns nothing from the status code. `403` is reserved
  for a caller who legitimately sees the document but lacks permission for that
  one action — a viewer trying to edit, an editor trying to rename. This
  distinction is tested explicitly, because it is easy to regress.
- **The database enforces what it can.** Duplicate shares are prevented by
  `UNIQUE(document_id, shared_with_user_id)` rather than a read-then-write in
  application code, so two simultaneous share requests cannot both succeed. Valid
  roles are a `CHECK` constraint, not just a TypeScript union.

The rules themselves live in `lib/access.ts` with no database imports, so they
can be read and tested as plain functions.

**2. An editing experience that feels finished.**

Autosave debounced at two seconds with a visible status, inline rename, working
keyboard shortcuts, and platform-aware tooltips. The document body is set in a
serif on a floating white page — the app chrome is software, the document is a
document. Small thing, but it is what makes it read as an editor rather than a
form with a `<textarea>`.

**3. Errors that say what to do.**

One `ApiError` type carries an HTTP status and a human-readable message; one
`route()` wrapper turns it into a response and converts anything unexpected into
a 500 without leaking internals. The client surfaces those exact messages as
inline notes or toasts, so a failed share says _"This document is already shared
with Bob"_ rather than _"Request failed"_.

---

## Deliberate cuts

**Real authentication.** Explicitly permitted by the brief. The trust boundary is
isolated in one function (`requireUser` in `lib/auth.ts`); swapping it for a
session lookup is the only change a real auth system needs. Nothing downstream
assumes the user came from a header.

**Real-time collaboration.** The brief says "collaborative", and this is
collaborative in the asynchronous sense — shared access, roles, independent
edits. Live cursors and conflict resolution need CRDTs or OT plus a WebSocket
layer, which is the whole timebox on its own. Two people editing simultaneously
will have last-write-win on the two-second autosave boundary. **This is the
sharpest limitation and the first thing I would fix.**

**Rendering Markdown on import.** A `.md` upload keeps its syntax as literal
text. Half-rendering Markdown is worse than not rendering it, and a correct
parser plus HTML sanitization was not affordable here. Export _to_ Markdown is
implemented and tested, so the round trip works in the direction that is safe.

**`.docx` upload.** Would have meant a heavyweight parsing dependency for one
format. Two text formats, done properly, seemed the better trade.

**Document version history.** Wanted it; it needs a snapshot table, a retention
policy, and a restore UI. Did not fit.

---

## Stretch goals

The brief invites one small enhancement. I built two, because they deepened work
that already existed rather than opening new surface area:

- **Role-based sharing permissions** — viewer and editor, changeable after the
  fact. This extends the access model that was already the most-tested part of
  the codebase, and it is where a sharing feature actually gets interesting.
- **Export to Markdown** — a pure function over the editor's HTML, fully tested,
  no new dependency, runs in the browser so it includes unsaved edits.

---

## Testing

53 unit tests, weighted toward the logic where a mistake is expensive:

- **`lib/access.test.ts`** — the whole permission matrix, including that a viewer
  gets `403` and a stranger gets `404`.
- **`lib/documents.test.ts`** — title normalization, and that `createDocument`
  uses the server-derived owner rather than anything in the request body.
- **`lib/upload.test.ts`** — file-type and size rejection, and that uploaded text
  is HTML-escaped so a file cannot inject markup.
- **`lib/export.test.ts`** — Markdown conversion, including entity decoding order.

Alongside these I ran a **61-check end-to-end script** against the running server
and a real database, covering every route's status codes and the full
owner/editor/viewer matrix. It is what caught the bugs that unit tests would not:
a shared editor receiving a misleading 404 instead of 403, and the underline tag
being stripped by its own sanitizer during export.

**What is not covered:** no component or browser tests. Given the time, testing
authorization logic bought more confidence per minute than asserting on rendered
markup. The UI was verified by hand.

---

## With another 2–4 hours

1. **Presence and edit collision handling** — at minimum, detect that the
   document changed underneath you and offer to reload rather than overwrite.
   The autosave boundary is the real weakness today.
2. **Component tests** for the editor and the share dialog.
3. **Markdown import**, with sanitization, closing the round trip.
4. **Pagination** on the dashboard — the queries are unbounded and fine for
   dozens of documents, not thousands.
5. **A share link with an expiry**, which is the natural next step for the
   permission model already in place.
