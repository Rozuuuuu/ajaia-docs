# Deliverables guide

Everything left to do, in the order to do it. Roughly **60–90 minutes** end to end.

Do them in this order — the video should show the deployed app, so deploying comes first.

- [ ] **Step 1** — Deploy and get the live URL (~15 min)
- [ ] **Step 2** — Prepare the demo data (~5 min)
- [ ] **Step 3** — Record the walkthrough video (~25 min with retakes)
- [ ] **Step 4** — Capture screenshots (~5 min, optional)
- [ ] **Step 5** — Fill in the three placeholder links (~5 min)
- [ ] **Step 6** — Assemble the Google Drive folder (~15 min)
- [ ] **Step 7** — Final check before sending (~10 min)

---

## Step 1 — Deploy and get the live URL

### 1a. Confirm the production database has the current schema

The schema changed late in the build: `document_shares` gained a `role` column and Carol was added as a third user. Production must have both.

**If Vercel's `DATABASE_URL` is the same Neon database as your `.env.local`** — most likely, if you have one Neon project — it is already migrated. Confirm:

```bash
npm run db:migrate -- --reset
```

That drops and rebuilds the tables, then prints the seeded users. You should see **Alice, Bob, and Carol**. If you see only Alice and Bob, the migration did not apply — stop and check which database `.env.local` points at.

**If Vercel uses a different database,** open the Neon console → your production project → **SQL Editor**, paste the entire contents of `db/schema.sql`, and run it. If the tables already exist there, run this first:

```sql
DROP TABLE IF EXISTS document_shares, documents, users CASCADE;
```

### 1b. Confirm the environment variable in Vercel

Vercel dashboard → your project → **Settings → Environment Variables**.

`DATABASE_URL` must exist and be ticked for **Production** *and* **Preview**. If you add or change it, you must redeploy — Vercel does not apply env var changes to an existing deployment.

### 1c. Deploy

```bash
git add -A
git commit -m "Ajaia Docs: collaborative document editor"
git push
```

Vercel builds automatically on push. Watch the build log in the dashboard.

> If the build fails with `DATABASE_URL is not set`, step 1b is the cause.

### 1d. Smoke-test the live URL before recording

Open the deployed URL and check, in order:

1. The header loads with a user switcher showing **Alice / Bob / Carol**.
2. **New document** creates a document and opens the editor.
3. Type a sentence — the status goes `Unsaved changes → Saving… → Saved`.
4. Refresh the page. **Your text is still there.** (This proves the production database is connected.)
5. Delete that test document.

**Do not record until all five pass.** Paste the URL somewhere handy — you need it three times in Step 5.

---

## Step 2 — Prepare the demo data

A clean start makes the video much easier to follow.

**Reset the database** so no leftover test documents appear:

```bash
npm run db:migrate -- --reset
```

**Create the upload demo file.** Save this as `meeting-notes.txt` somewhere easy to reach in a file picker (Desktop is fine):

```text
Q3 planning notes

Three things to decide this week.

Budget sign-off is still blocked on finance.
Hiring plan needs one more round of review.
```

**Create a rejection demo file.** Any PDF works. If you do not have one handy, rename a copy of `meeting-notes.txt` to `notes.pdf` — the server checks the extension, so it will be rejected exactly the same way.

**Set up your browser:**

- Close unrelated tabs; hide your bookmarks bar (`Ctrl+Shift+B`).
- Open **two windows side by side** — or one normal window and one incognito window. This lets you show Alice and Carol at the same time without switching back and forth, which reads much better on video.
- Zoom to **110–125%** (`Ctrl` and `+`). Text that is comfortable on your monitor is unreadable in a compressed video.

---

## Step 3 — Record the walkthrough video

**Target: 3–5 minutes.** The script below runs about **4 minutes 40 seconds** spoken at a normal pace.

### Recording tool

**Loom** (easiest) — [loom.com](https://loom.com). The free tier records up to 5 minutes, which fits. Choose **Screen only** or **Screen + camera**. When done, open **Share → Privacy → Anyone with the link**.

**Or OBS + YouTube** — record locally, upload to YouTube, set visibility to **Unlisted**.

Either is explicitly fine per the brief.

### The script

Read it in your own words rather than word-for-word — it will sound better. The **bold** notes are what to do on screen.

---

**[0:00 – 0:20] Opening**

> "Hi, I'm Lloyd. This is Ajaia Docs, a collaborative document editor built for the AI-Native Full Stack assignment. It's Next.js and Postgres, deployed on Vercel. There's no login — auth is mocked with a user switcher, which was a deliberate scope decision I'll come back to."

**Show the deployed URL in the address bar. Point at the switcher.**

---

**[0:20 – 1:10] Creating and editing**

> "I'm Alice. I'll create a document."

**Click New document.**

> "The title is editable in place — I'll call it Q3 Planning."

**Click the title, type `Q3 Planning`, press Enter.**

> "The editor supports the formatting the brief asked for: bold, italic, underline, two heading levels, and both list types."

**Type a heading, apply H1. Type a sentence, bold a couple of words. Add a bulleted list with two items.**

> "Notice the save status up here. It's debounced — two seconds after I stop typing, it saves automatically."

**Point at `Saving…` → `Saved`. Then refresh the page.**

> "And it's genuinely persisted, not just local state."

---

**[1:10 – 1:40] File upload**

**Go back to the dashboard.**

> "You can also import a file. It accepts .txt and .md only — that limit is stated on the button and in the README, and it's enforced on the server, not just in the file picker."

**Click Upload file, pick `meeting-notes.txt`.**

> "The filename becomes the document title, and the content is parsed server-side into a new document. The file itself is never stored — Vercel's filesystem is ephemeral, so only the parsed text goes to the database."

**Now click Upload file again and pick `notes.pdf`.**

> "And anything else is rejected with a message that says what went wrong."

---

**[1:40 – 3:00] Sharing — the centerpiece**

> "Sharing is where I spent most of my time, because it's the feature where a shortcut becomes a security bug."

**Open Q3 Planning, click Share.**

> "I'll give Bob edit access, and Carol view-only access."

**Share with Bob as *Can edit*. Share with Carol as *Can view*.**

> "Now let me switch to Bob."

**Switch user to Bob.**

> "The document shows up under 'Shared with me', visually distinct from the ones he owns, and the card tells him he can edit it. He can change the text —"

**Open it, type a word.**

> "— but there's no Rename, no Delete, no Share. Those are owner-only, and that's enforced on the server, not just hidden in the UI."

**Switch to Carol** (or point at your second window).

> "Carol has view-only. Same document, but it's marked read-only and the formatting toolbar isn't rendered at all — there are no buttons for her to click that would fail."

**Switch back to Alice, open Share, change Carol to *Can edit*.**

> "And the owner can change that after the fact."

**Switch to Carol and refresh — the toolbar is now there.**

> "Now she has the toolbar."

---

**[3:00 – 3:15] Export**

> "Any document exports to Markdown — it runs in the browser off the current text, so it includes edits that haven't autosaved yet."

**Click Export. Show the downloaded file.**

---

**[3:15 – 3:50] What I deprioritized**

> "Four things I cut deliberately.
>
> **Real-time collaboration** — this is collaborative in the async sense: shared access, roles, independent edits. Live cursors need CRDTs and a WebSocket layer, which is the whole timebox on its own. Two people editing at the same instant get last-write-win on the autosave boundary. That's the sharpest limitation and the first thing I'd fix.
>
> **Rendering Markdown on import** — a .md file comes in as literal text. Half-rendering Markdown is worse than not rendering it, and a correct parser plus sanitization didn't fit. Export to Markdown *is* done, so the round trip works in the safe direction.
>
> **.docx upload** — a heavyweight dependency for one format.
>
> **Version history** — wanted it; it needs a snapshot table and a restore UI."

---

**[3:50 – 4:20] Key implementation decisions**

> "Two decisions I'd defend in review.
>
> **The client never says who it is.** Requests carry a user-id header, but that only answers *who is asking* — never *what they may do*. It's resolved against the database on every request, and permissions are re-derived from the database every time. There's a test asserting that an `owner_id` smuggled into a request body is ignored.
>
> **Missing access returns 404, not 403.** If you probe for document IDs you don't have access to, the status code tells you nothing about whether they exist. 403 is reserved for someone who legitimately sees a document but can't perform that one action — like Carol trying to edit. That distinction is tested explicitly."

---

**[4:20 – 4:40] AI workflow and close**

> "I used Claude Code as a pair programmer. It was fastest at boilerplate — routes, schema, dialogs — and at generating the 53 unit tests from an outline I specified.
>
> The most valuable thing it built was a 61-check end-to-end script that hits every route against a real database. That caught two bugs a green unit-test run had missed: a shared editor getting a misleading 404 instead of a 403, and the Markdown exporter stripping the underline tag it had just preserved.
>
> I overruled it in a few places — it suggested a driver option that type-checked but did nothing at runtime, which I only caught by probing the live database.
>
> Full detail is in the architecture and AI workflow notes. Thanks for watching."

---

### After recording

- Watch it back **at full size**. Is the text readable? Is the audio clear?
- Confirm it is **3–5 minutes**. Over 5 — cut the formatting demo in section 2.
- **Set the privacy to unlisted / anyone-with-link**, then open the link in an incognito window to prove it plays without a login. This is the single most common submission mistake.

---

## Step 4 — Screenshots (optional but recommended)

Setup requires no credentials, so this is not strictly required. Three screenshots make the folder easier to skim.

On Windows, `Win + Shift + S` opens the snipping tool.

Capture:

1. `01-dashboard.png` — the dashboard with documents in both sections
2. `02-editor.png` — the editor with formatted text and the toolbar
3. `03-sharing.png` — the share dialog showing Bob as editor and Carol as viewer

Put them in a `screenshots/` folder.

**For a GIF instead:** [ScreenToGif](https://www.screentogif.com/) is free. Record the share-then-switch-user flow, about 10 seconds, and keep it under 10 MB.

---

## Step 5 — Fill in the three placeholder links

Three files have `_<add your ... here>_` placeholders. All three must be filled.

| File            | What to replace                                     |
| --------------- | --------------------------------------------------- |
| `README.md`     | `**Live app:**` → your Vercel URL                   |
| `VIDEO.md`      | `**URL:**` → your video link                        |
| `SUBMISSION.md` | Both the live application URL *and* the video link  |

Then, in `SUBMISSION.md`, tick the two unchecked rows in the coverage table:

```diff
- | Live deployment | ⬜ **Deploy and add the URL above** |
+ | Live deployment | ✅ Deployed on Vercel |

- | Walkthrough video | ⬜ **Record and add the URL** |
+ | Walkthrough video | ✅ Linked above |
```

**Also read `AI-WORKFLOW.md` before submitting.** It opens with a note asking you to add any other AI tools you used and to cut anything that does not match your own account of the work. Delete that note once you have done so — it should read as your statement, not as instructions to yourself.

Verify nothing was missed:

```bash
grep -rnE "add your|paste your|<add" *.md | grep -v DELIVERABLES-GUIDE
```

That should return **nothing**.

---

## Step 6 — Assemble the Google Drive folder

### 6a. Build a clean copy of the source

Never upload `node_modules` or build output — and **never upload `.env.local`, which contains your live database password.**

From the project folder:

```bash
git archive --format=zip --output=../ajaia-docs-source.zip HEAD
```

`git archive` only includes committed, non-ignored files, so `.env.local`, `node_modules`, and `.next` are excluded automatically. This is safer than zipping the folder by hand.

> Make sure you committed the docs first (Step 1c), or they will be missing from the archive.

**Verify the archive is safe before uploading:**

```bash
unzip -l ../ajaia-docs-source.zip | grep -iE "env|node_modules" || echo "CLEAN"
```

It must print `CLEAN`. If `.env.local` appears, stop and remove it.

### 6b. Create the Drive folder

Create a folder named **`Lloyd Rosales — Ajaia Full Stack Assignment`** and put in it:

| File | Source |
| ---- | ------ |
| `ajaia-docs-source.zip` | from 6a |
| `README.md` | copy from the repo |
| `ARCHITECTURE.md` | copy from the repo |
| `AI-WORKFLOW.md` | copy from the repo |
| `SUBMISSION.md` | copy from the repo |
| `VIDEO.md` | copy from the repo — this is the required "text file with the video URL" |
| `screenshots/` | optional, from Step 4 |

Copying the four `.md` files in **alongside** the zip matters: a reviewer should be able to read your architecture note without downloading and unzipping anything. The brief asks for them as folder contents, not just repo contents.

> Prefer a GitHub link to a zip? Add it to `SUBMISSION.md` as well, but still include the zip — the brief asks for the source code in the folder, and a private repo the reviewer cannot open is a failed submission.

### 6c. Share the folder

Right-click the folder → **Share** → **General access** → **Anyone with the link** → **Viewer**.

Then **open the link in an incognito window.** If it asks you to request access, the permission did not apply.

---

## Step 7 — Final check before sending

Run these in the repo:

```bash
npm run typecheck   # no output = clean
npm run lint        # no output = clean
npm test            # 53 passed
npm run build       # compiled successfully
```

Then check by hand:

- [ ] Live URL opens in **incognito** and works
- [ ] Video link plays in **incognito**, and is 3–5 minutes
- [ ] Drive folder opens in **incognito**
- [ ] The placeholder check from Step 5 returns nothing
- [ ] The zip contains **no** `.env.local` and **no** `node_modules`
- [ ] `SUBMISSION.md` has both links filled and both rows ticked
- [ ] `AI-WORKFLOW.md` reads as your own account, with the reminder note removed
- [ ] The three seeded users are listed where a reviewer will see them (they are, in both `README.md` and `SUBMISSION.md`)

### What you are sending

One Google Drive folder link, plus the live product URL. Both must be openable by someone who is not signed in as you.
