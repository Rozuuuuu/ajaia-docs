# AI workflow note

> **Before submitting:** this note describes the session as it actually
> happened. Add any other tools you used, and cut anything that does not match
> your own account of the work.

## Tools

- **Claude Code (Opus 5)** — primary tool, used as a pair programmer in the
  terminal with direct access to the repo, the shell, and the Neon database.
- _<add any others: editor completions, chat assistants, etc.>_

## Where AI materially sped things up

**Boilerplate with a known shape.** Route handlers, the schema, the migration
runner, dialog components, and the Tailwind design tokens. This is work where I
know exactly what I want and typing it is the only cost. Easily the largest time
saving.

**Test enumeration.** I decided *what* to test — the permission matrix, the
owner-id trust boundary, entity-decoding order in the exporter. Generating the
53 cases from that outline was much faster than writing each by hand, and the
breadth caught two real bugs I would probably have shipped.

**Throwaway verification tooling.** A 61-check end-to-end shell script that
exercises every route against the running server and a real database. I would
not have written this by hand in a 4–6 hour budget, and it turned out to be the
highest-value artifact in the session — it caught bugs the unit tests could not.

**Documentation.** First drafts of this file, the README, and the architecture
note, from the actual contents of the repo.

## What I changed or rejected

**Rejected: the driver's own type-parser option.** The first attempt at keeping
Postgres timestamps as strings used the `types` option on `neon()`. It type-checks
and looks right. A probe against the real database showed timestamps still
arriving as `Date` — the option is only honored per-query, not at client
construction. Replaced with normalization in the two row helpers, which are
already the single place row shapes are asserted. **The lesson: the type
signature said the option existed; only running it showed it did nothing.**

**Rejected: following my own spec on the Underline extension.** My plan said
"StarterKit plus Underline". That was correct for Tiptap v2; v3 bundles Underline
into StarterKit, so adding it separately registers a duplicate extension.
Verified by reading the installed package source rather than trusting either my
plan or the model's assumption, then removed the redundant dependency.

**Fixed: an authorization bug in generated code.** The first `assertCanShareWith`
recomputed the caller's access with `isShared: false` hardcoded. The effect: a
user who *had* been shared a document and tried to re-share it got a misleading
`404` instead of `403`. Caught by reading the control flow, not by a test — the
tests at that point asserted "it throws", which it did, for the wrong reason.
Rewrote it to take the already-resolved access level.

**Fixed: a sanitizer that ate its own output.** The Markdown exporter preserved
`<u>` tags, then stripped all remaining HTML — removing the very tag it had just
preserved. Caught by a test I had asked for specifically because I expected that
interaction to be fragile.

**Rewrote rather than suppressed: a lint rule.** Next 16's React Compiler rule
flags any effect reaching a `setState`, which is what fetch-on-mount is. The easy
path was four `eslint-disable` comments. Instead I consolidated the triplicated
load/error/abort logic into one `useResource` hook, took the exception once, and
documented why — along with the real fix (Server Components) and why it is not
available while the mocked user lives in the browser.

**Cut: scope the model would happily have expanded.** Markdown rendering on
import, `.docx` support, and version history were all discussed and deliberately
left out. Reasoning is in the architecture note. Deciding what *not* to build was
mine; the model had no opinion about the timebox.

## How I verified correctness

I did not treat generated code as working code. Every layer had a check that runs
against something real:

| Concern              | How it was checked                                                        |
| -------------------- | ------------------------------------------------------------------------- |
| Types                | `tsc --noEmit` clean; no `any` in the codebase                             |
| Lint                 | `eslint .` clean, with the single documented exception above               |
| Logic                | 53 Vitest unit tests, weighted toward the permission matrix                |
| Real behaviour       | 61-check end-to-end script against the running server and a live database  |
| Build                | `next build` clean before every checkpoint                                 |
| Database assumptions | Probed the live database directly rather than trusting the driver's types  |

The end-to-end script mattered most. Unit tests confirm the logic I *wrote* is
the logic I *meant*; only real HTTP calls against a real database confirm the
wiring between them. Both bugs above survived a green unit-test run.

**UX quality** was verified by hand — clicking through the flows as each of the
three seeded users. This is the weakest link in my verification: there are no
browser tests, and the browser automation available in the session could not
connect, so the visual layer rests on manual review.

## The honest summary

AI wrote most of the characters in this repo. The decisions that determined
whether it works — 404-versus-403 for unauthorized access, putting the
uniqueness constraint in the database rather than application code, deriving the
owner id server-side, and which four features to cut — were mine, and in three
cases they meant overruling what was generated. The verification harness is what
made that division of labour safe.
