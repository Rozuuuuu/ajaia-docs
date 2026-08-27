# Submission — Ajaia Docs

**Candidate:** Lloyd C. Rosales · code.with.lloyd@gmail.com
**Assignment:** AI-Native Full Stack Developer

---

## Links

| Item              | Where                                        |
| ----------------- | -------------------------------------------- |
| Live application  | _<add your Vercel URL>_                      |
| Walkthrough video | _<add your Loom/YouTube link>_ (also in `VIDEO.md`) |
| Source code       | This folder                                  |

**No credentials are required.** Auth is mocked — a switcher in the top-right
selects which seeded user you are.

| Name  | Email            | Use in the demo               |
| ----- | ---------------- | ----------------------------- |
| Alice | `alice@test.com` | Document owner                |
| Bob   | `bob@test.com`   | Shared with **edit** access   |
| Carol | `carol@test.com` | Shared with **view** access   |

---

## What is included

| File                | Contents                                                   |
| ------------------- | ---------------------------------------------------------- |
| `README.md`         | Setup, run instructions, seeded users, feature list, permission matrix |
| `ARCHITECTURE.md`   | What was prioritized, what was cut, testing strategy, next steps |
| `AI-WORKFLOW.md`    | Tools used, where AI helped, what was changed or rejected, verification |
| `VIDEO.md`          | Walkthrough video URL                                      |
| `SUBMISSION.md`     | This file                                                  |
| `db/schema.sql`     | Full database schema and seed data                         |
| `app/`, `lib/`, `components/` | Application source                               |
| `lib/*.test.ts`     | 53 unit tests                                              |

---

## Requirement coverage

| Requirement | Status |
| ----------- | ------ |
| Create / rename / edit / save / reopen documents | ✅ Complete |
| Rich text: bold, italic, underline, headings, lists | ✅ Complete |
| File upload into the product workflow | ✅ `.txt` and `.md` → new document; limit stated in UI and README |
| Sharing: owner, grant access, owned vs shared distinction | ✅ Complete, plus roles |
| Persistence across refresh, formatting preserved | ✅ Postgres |
| Setup and run instructions | ✅ `README.md` |
| Live deployment | ⬜ **Deploy and add the URL above** |
| Validation and error handling | ✅ Server-side on every route; inline and toast errors in the UI |
| At least one meaningful automated test | ✅ 53 unit tests + a 61-check end-to-end script |
| Architecture note | ✅ `ARCHITECTURE.md` |
| AI workflow note | ✅ `AI-WORKFLOW.md` |
| Walkthrough video | ⬜ **Record and add the URL** |

**Optional stretch — two implemented:**

- ✅ **Role-based sharing permissions** beyond basic access (viewer / editor,
  changeable after sharing)
- ✅ **Export to Markdown**

---

## Working, incomplete, and next

**Working end to end:** everything in the table above except the two unchecked
rows. Every route is authorization-checked server-side and exercised by the
end-to-end script against a live database.

**Known limitations:**

- **No real-time collaboration.** Two people editing the same document
  simultaneously will have last-write-win at the two-second autosave boundary.
  This is the sharpest limitation.
- **Markdown files import as literal text**, not rendered formatting. Export to
  Markdown *is* implemented, so the round trip works in the safe direction.
- **No `.docx` support** — it would have meant a heavyweight parser for one format.
- **No component or browser tests.** Testing was concentrated on authorization
  logic; the UI was verified manually.

**With another 2–4 hours,** in priority order:

1. Edit-collision detection — notice the document changed underneath you and
   offer to reload rather than silently overwrite.
2. Component tests for the editor and share dialog.
3. Markdown import with sanitization.
4. Pagination on the dashboard queries.

Reasoning for each cut is in `ARCHITECTURE.md`.
