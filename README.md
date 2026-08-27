# Ajaia Docs

A lightweight collaborative document editor — create, edit, upload, and share
rich-text documents with role-based access.

Built for the Ajaia AI-Native Full Stack Developer assignment.

- **Live app:** <https://ajaia-docs-seven-rho.vercel.app>
- **Walkthrough video:** see `VIDEO.md`
- **Architecture note:** [`ARCHITECTURE.md`](./ARCHITECTURE.md)
- **AI workflow note:** [`AI-WORKFLOW.md`](./AI-WORKFLOW.md)

---

## Reviewing it quickly

There is **no login**. Auth is deliberately mocked: a switcher in the top-right
picks which seeded user you are, and your choice survives a refresh. Three users
are seeded so that sharing can be demonstrated with an owner, an editor, and a
viewer at the same time.

| Name  | Email             |
| ----- | ----------------- |
| Alice | `alice@test.com`  |
| Bob   | `bob@test.com`    |
| Carol | `carol@test.com`  |

**A two-minute tour of the sharing model:**

1. As **Alice**, create a document and type something. Watch the status go
   `Unsaved changes → Saving… → Saved`.
2. Click **Share**. Give **Bob** _Can edit_ and **Carol** _Can view_.
3. Switch to **Bob**. The document is under _Shared with me_ and he can edit the
   text, but has no Rename, Delete, or Share controls.
4. Switch to **Carol**. She sees the same document marked **Read-only** — the
   formatting toolbar is not rendered for her at all.
5. Back as **Alice**, change Carol's role to _Can edit_ and watch her gain the
   toolbar.

---

## Running it locally

**Requirements:** Node 20.6+ (the setup script uses Node's built-in `--env-file`)
and any Postgres database. It was developed against [Neon](https://neon.tech),
whose free tier is enough — no paid dependency is required.

```bash
# 1. Install
npm install

# 2. Point at your database
echo 'DATABASE_URL=postgresql://user:pass@host/db' > .env.local

# 3. Create the tables and seed the three users
npm run db:migrate

# 4. Run
npm run dev          # http://localhost:3000
```

`npm run db:migrate` applies [`db/schema.sql`](./db/schema.sql). If the tables
already exist, re-run it as `npm run db:migrate -- --reset` to drop and rebuild
them.

### Scripts

| Command                  | What it does                                  |
| ------------------------ | --------------------------------------------- |
| `npm run dev`            | Development server                            |
| `npm run build`          | Production build                              |
| `npm test`               | Unit tests (Vitest)                           |
| `npm run typecheck`      | `tsc --noEmit`                                |
| `npm run lint`           | ESLint                                        |
| `npm run db:migrate`     | Apply the schema; `-- --reset` to rebuild it  |

### Deploying

The only required environment variable is `DATABASE_URL`. Set it in your Vercel
project for both Production and Preview, then deploy. Run `npm run db:migrate`
once against the production database before the first visit.

---

## What it does

**Documents.** Create, rename, edit, delete. Content autosaves two seconds after
you stop typing, with a visible save status. Documents reopen exactly as left.

**Rich text.** Bold, italic, underline, H1, H2, bulleted and numbered lists —
via [Tiptap](https://tiptap.dev). Standard keyboard shortcuts work, and the
toolbar tooltips show the right modifier for your platform (`⌘` on Mac, `Ctrl`
elsewhere).

**File upload.** Import a **`.txt` or `.md`** file as a new document; the
filename becomes the title. **These are the only two accepted formats** — the
limit is stated on the dashboard and enforced server-side regardless of what the
file picker allows through. Files are capped at 1 MB. The file itself is never
stored, only the parsed text, because Vercel's filesystem is ephemeral.

> Markdown syntax is imported as literal text, not rendered into formatting.
> That is a deliberate cut — see the architecture note.

**Sharing with roles.** An owner grants another user either **Can edit** or
**Can view**, changes that role later, or revokes it. Owned and shared documents
appear in separate, visually distinct sections, and each shared card shows the
role you were given.

**Export.** Any document can be downloaded as Markdown.

### Who can do what

| Action              | Owner | Editor | Viewer |
| ------------------- | :---: | :----: | :----: |
| Open and read       |  ✅   |   ✅   |   ✅   |
| Edit content        |  ✅   |   ✅   |   —    |
| Export to Markdown  |  ✅   |   ✅   |   ✅   |
| Rename              |  ✅   |   —    |   —    |
| Delete              |  ✅   |   —    |   —    |
| Share and revoke    |  ✅   |   —    |   —    |

Every one of these rules is enforced on the server and covered by tests. The
client is never trusted to report who it is or what it owns.

---

## Testing

```bash
npm test
```

53 unit tests across access control, document creation, upload parsing, and
Markdown export. See the architecture note for what is covered and what is not.
