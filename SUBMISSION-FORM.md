# Ajaia Docs — AI-Native Full Stack Developer Assignment

**Lloyd C. Rosales** · code.with.lloyd@gmail.com

A lightweight collaborative document editor: rich-text editing, file import, and
role-based sharing, backed by Postgres.

---

## Links

| | |
| --- | --- |
| **Live app** | <https://ajaia-docs-seven-rho.vercel.app> |
| **Google Drive folder** | <https://drive.google.com/drive/folders/1iwoKyoA1QC2J_5RwU2SQOqS43HF1w3pk?usp=sharing> |
| **Source (GitHub)** | <https://github.com/Rozuuuuu/ajaia-docs> |
| **Walkthrough video** | Not included — see the note below |

**No credentials needed.** Authentication is deliberately mocked — a switcher in
the top-right picks which seeded user you are, and the choice persists across
refresh. Three users are seeded so the full sharing model can be seen at once.

| Name | Email | Role in the demo |
| --- | --- | --- |
| Alice | `alice@test.com` | Document owner |
| Bob | `bob@test.com` | Shared with **edit** access |
| Carol | `carol@test.com` | Shared with **view-only** access |

---

## A note on the walkthrough video

I was not able to record the walkthrough video within the time limit. I chose to
spend the time I had left on the build and the written notes rather than submit a
rushed recording, and I would rather say that plainly than pad the submission.

Everything the video was meant to cover is written up in this document instead:
the main user flow is the two-minute review path immediately below, what works
end to end is the requirement coverage table, and the deprioritized work, the key
implementation decisions and the AI workflow each have their own section. The app
is deployed and needs no credentials, so the flow can be exercised directly.

I am happy to record the walkthrough on request, or to walk through the app live
in a call, whichever is more useful.

---

## Two-minute review path

1. As **Alice**, create a document and type. Watch the status go
   `Unsaved changes → Saving… → Saved`, then refresh to confirm it persisted.
2. Click **Share**. Give **Bob** _Can edit_ and **Carol** _Can view_.
3. Switch to **Bob** — the document appears under _Shared with me_, visually
   distinct from owned documents. He can edit the text but has no Rename,
   Delete, or Share controls.
4. Switch to **Carol** — same document, marked **Read-only**, and the formatting
   toolbar is not rendered at all.
5. Back as **Alice**, change Carol's role to _Can edit_. She gains the toolbar.

---

## Stack

| Layer | Choice | Why |
| --- | --- | --- |
| Framework | Next.js 16 (App Router, TypeScript) | One deployable unit for UI and API; Route Handlers keep the backend beside the frontend. |
| Database | Neon Postgres (`@neondatabase/serverless`) | Real foreign keys and unique constraints; connects over HTTP, so it suits serverless functions with no pooling layer. |
| Editor | Tiptap 3 | Gives a correct contenteditable model — selection, undo, list nesting — which is the expensive part of an editor to get right. |
| Styling | Tailwind v4 | Fast iteration without a parallel CSS file to maintain. |
| Tests | Vitest | Near-zero config, fast enough to run on every change. |
| Hosting | Vercel | Zero-config for Next.js; free tier is sufficient. |

No paid dependency or service is required to run or review this.

---

## Requirement coverage

| Requirement | Status |
| --- | --- |
| Create / rename / edit / save / reopen documents | Complete |
| Rich text: bold, italic, underline, headings, lists | Complete |
| File upload into the product workflow | Complete — `.txt` and `.md` become new documents |
| Sharing: owner, grant access, owned vs shared distinction | Complete, plus roles |
| Persistence across refresh, formatting preserved | Complete — Postgres |
| Setup and run instructions | `README.md` |
| Live deployment | Deployed on Vercel |
| Validation and error handling | Server-side on every route; inline and toast errors in the UI |
| At least one meaningful automated test | 53 unit tests + a 61-check end-to-end script |
| Architecture note | `ARCHITECTURE.md` |
| AI workflow note | `AI-WORKFLOW.md` |
| Walkthrough video | Not included — see `VIDEO.md` |

**Optional stretch — two implemented:**

- **Role-based sharing permissions** beyond basic access — viewer and editor,
  changeable after the fact.
- **Export to Markdown** — a pure function over the editor's HTML, fully tested,
  no new dependency.

---

## What each feature actually does

**Documents.** Create, rename inline, edit, delete with confirmation. Content
autosaves two seconds after you stop typing, with a visible save status. The
pending save is flushed on navigation, so leaving the page mid-sentence does not
lose the last few seconds.

**Rich text.** Bold, italic, underline, H1, H2, bulleted and numbered lists.
Standard keyboard shortcuts work, and toolbar tooltips show the correct modifier
for the reader's platform (`⌘` on Mac, `Ctrl` elsewhere).

**File upload.** Import a `.txt` or `.md` file as a new document; the filename
becomes the title. **These are the only two accepted formats** — stated on the
control and in the README, and enforced server-side regardless of what the file
picker allows through. Files are capped at 1 MB. The file itself is never
written to disk, only the parsed text, because Vercel's filesystem is ephemeral.
Uploaded text is HTML-escaped, so a file cannot inject markup.

**Sharing with roles.** An owner grants another user **Can edit** or **Can
view**, changes that role later, or revokes it. Owned and shared documents sit in
separate, visually distinct sections, and each shared card shows the role granted.

**Export.** Any document downloads as Markdown. It runs in the browser off the
current editor state, so it includes edits that have not autosaved yet.

### Permission matrix

| Action | Owner | Editor | Viewer |
| --- | :---: | :---: | :---: |
| Open and read | yes | yes | yes |
| Edit content | yes | yes | — |
| Export to Markdown | yes | yes | yes |
| Rename | yes | — | — |
| Delete | yes | — | — |
| Share and revoke | yes | — | — |

Every rule is enforced on the server and covered by tests.

---

## Key implementation decisions

**1. The client never says what it may do.**

Requests carry an `x-user-id` header, but that header only answers _who is
asking_ — never _what they may do_. It is resolved against the `users` table on
every request, and every permission is then re-derived from the database.
`createDocument` takes the owner as an argument rather than reading it from the
body; there is a test asserting that an `owner_id` smuggled into a request
payload is ignored.

The whole mocked-auth surface is one function (`requireUser` in `lib/auth.ts`).
Swapping it for a real session lookup is the only change a real auth system
needs — nothing downstream assumes the user came from a header.

**2. Missing access returns 404, not 403.**

A stranger probing `/api/documents/41` and `/api/documents/42` learns nothing
from the status code. `403` is reserved for a caller who legitimately sees the
document but lacks permission for that one action — a viewer trying to edit, an
editor trying to rename. This distinction is tested explicitly, because it is
easy to regress into leaking existence.

**3. The database enforces what it can.**

Duplicate shares are prevented by `UNIQUE(document_id, shared_with_user_id)`
rather than a read-then-write in application code, so two simultaneous share
requests cannot both succeed. Valid roles are a `CHECK` constraint, not just a
TypeScript union.

**4. Authorization rules are pure functions.**

`lib/access.ts` has no database imports, so the permission model can be read and
tested as plain logic separate from the queries that feed it.

---

## What I deliberately deprioritized

**Real-time collaboration.** The brief says "collaborative", and this is
collaborative in the asynchronous sense — shared access, roles, independent
edits. Live cursors and conflict resolution need CRDTs or OT plus a WebSocket
layer, which is the entire timebox on its own. Two people editing simultaneously
get last-write-win at the two-second autosave boundary. **This is the sharpest
limitation and the first thing I would fix.**

**Rendering Markdown on import.** A `.md` upload keeps its syntax as literal
text. Half-rendering Markdown is worse than not rendering it, and a correct
parser plus HTML sanitization was not affordable here. Export _to_ Markdown is
implemented and tested, so the round trip works in the direction that is safe.

**`.docx` upload.** A heavyweight parsing dependency for one format. Two text
formats done properly seemed the better trade.

**Document version history.** Wanted it; it needs a snapshot table, a retention
policy, and a restore UI. Did not fit.

**Component and browser tests.** Testing authorization logic bought more
confidence per minute than asserting on rendered markup. The UI was verified by
hand across the three seeded users.

---

## Testing

**53 Vitest unit tests**, weighted toward the logic where a mistake is expensive:

- `lib/access.test.ts` — the full permission matrix, including that a viewer gets
  `403` and a stranger gets `404`.
- `lib/documents.test.ts` — title normalization, and that `createDocument` uses
  the server-derived owner rather than anything in the request body.
- `lib/upload.test.ts` — file-type and size rejection, and that uploaded text is
  escaped so a file cannot inject markup.
- `lib/export.test.ts` — Markdown conversion, including entity-decoding order.

**Plus a 61-check end-to-end script** run against the live server and a real
database, covering every route's status codes and the full owner/editor/viewer
matrix.

The end-to-end layer is what earned its keep. Unit tests confirm the logic I
wrote is the logic I meant; only real HTTP calls against a real database confirm
the wiring between them. It caught two bugs that survived a green unit-test run:

- a shared editor receiving a misleading `404` instead of `403` when attempting
  to re-share, caused by an access level recomputed with the wrong argument;
- the Markdown exporter stripping the `<u>` tag it had just preserved, because
  the generic tag-stripper ran after the preservation step.

```bash
npm test        # 53 passed
npm run typecheck
npm run lint
npm run build
```

All clean. No `any` in the codebase.

---

## AI workflow

**Tool:** Claude Code (Opus 5), used as a pair programmer in the terminal with
access to the repo, the shell, and the database.

**Where it materially helped:**

- **Boilerplate with a known shape** — route handlers, schema, migration runner,
  dialog components, design tokens. Work where I know exactly what I want and
  typing is the only cost. The largest time saving by far.
- **Test enumeration.** I decided *what* to test — the permission matrix, the
  owner-id trust boundary, entity-decoding order. Generating the 53 cases from
  that outline was far faster than writing each by hand, and the breadth caught
  two real bugs.
- **Throwaway verification tooling.** The 61-check end-to-end script is something
  I would not have hand-written inside a 4–6 hour budget, and it turned out to be
  the highest-value artifact of the session.

**What I changed or rejected:**

- **Rejected a driver option that type-checked but did nothing.** The first
  approach to keeping Postgres timestamps as strings used the `types` option on
  `neon()`. It compiles and looks correct. Probing the live database showed
  timestamps still arriving as `Date` — the option is only honored per-query, not
  at client construction. Replaced with normalization in the two row helpers.
  The signature said the option existed; only running it showed it did nothing.
- **Rejected my own plan on the Underline extension.** The plan said "StarterKit
  plus Underline" — correct for Tiptap v2, but v3 bundles Underline into
  StarterKit, so adding it separately registers a duplicate. Confirmed by reading
  the installed package source rather than trusting the plan or the model.
- **Fixed an authorization bug in generated code.** `assertCanShareWith`
  recomputed access with a hardcoded `isShared: false`, so a shared user
  attempting to re-share got `404` instead of `403`. Caught by reading control
  flow, not by a test — the tests asserted "it throws", which it did, for the
  wrong reason.
- **Rewrote rather than suppressed a lint rule.** Next 16's React Compiler rule
  flags any effect reaching a `setState`, which is what fetch-on-mount is. The
  easy path was four `eslint-disable` comments. Instead I consolidated the
  triplicated load/error/abort logic into one `useResource` hook, took the
  exception once, and documented why.
- **Cut scope the model would happily have expanded.** Markdown rendering on
  import, `.docx`, and version history were all discussed and left out.

**How I verified:** `tsc --noEmit` clean, `eslint` clean, 53 unit tests, the
61-check end-to-end script against a real database, and `next build` clean before
every checkpoint. Database assumptions were probed directly rather than trusted
from the driver's types.

**Honest summary:** AI wrote most of the characters in this repo. The decisions
that determined whether it works — 404-versus-403, putting uniqueness in the
database rather than application code, deriving the owner id server-side, and
which four features to cut — were mine, and in three cases meant overruling what
was generated. The verification harness is what made that division of labour
safe.

---

## Running it locally

Requires Node 20.6+ and any Postgres database. Developed against Neon's free
tier.

```bash
npm install
echo 'DATABASE_URL=postgresql://user:pass@host/db' > .env.local
npm run db:migrate      # creates tables, seeds Alice / Bob / Carol
npm run dev             # http://localhost:3000
```

`npm run db:migrate -- --reset` drops and rebuilds if the tables already exist.
The only environment variable is `DATABASE_URL`.

---

## What is working, what is not, and what is next

**Working end to end:** every row in the coverage table above. Every route is
authorization-checked server-side and exercised by the end-to-end script against
a live database.

**Known limitations:**

- No real-time collaboration; simultaneous edits are last-write-win at the
  autosave boundary.
- `.md` files import as literal text, not rendered formatting.
- No `.docx` support.
- No component or browser tests; the UI was verified manually.
- Dashboard queries are unpaginated — fine for dozens of documents, not
  thousands.

**With another 2–4 hours, in priority order:**

1. **Edit-collision detection** — notice the document changed underneath you and
   offer to reload rather than silently overwrite. The autosave boundary is the
   real weakness today.
2. **Component tests** for the editor and the share dialog.
3. **Markdown import** with sanitization, closing the round trip.
4. **Pagination** on the dashboard queries.
5. **A share link with an expiry**, the natural next step for the permission
   model already in place.
