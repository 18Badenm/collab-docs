# Project prompt: Ajaia collaborative document editor

Self-contained handoff. Read all of it, then read `agent/README.md` before touching any file.
Last updated: 2026-12-29.

## Status

- The user approved the plan, the stubs, the build, Neon tables with seed users, and the Vercel deploy (2026-12-29).
- T2 code works locally: demo login, create, list, open, 404 for no access. 19 tests pass, 46 are still `it.todo`.
- Live and verified at https://collab-docs-delta-puce.vercel.app: seed users, sign-in, create, list, 404 for no access. Neon (`neon-erin-crystal`, us-east-1) is connected to Vercel project `collab-docs`.
- `.env.local` now holds `DATABASE_URL`, so `npm run dev` uses the SAME database as the live site. Tests still use in-memory PGlite.
- Vercel functions run in sfo1 while the database is in us-east-1: add `vercel.json` with `{"regions":["iad1"]}` on the next deploy.
- T3 is done and live: editor, toolbar, rename, autosave with conflict handling, page break. 38 tests pass, 32 `it.todo`.
- StarterKit's `trailingNode` is off, so opening a document never saves it. `vercel.json` pins functions to iad1.
- Launch config `app-local` (in `.claude/`) runs the dev server on local PGlite even though `.env.local` has `DATABASE_URL`.
- Browser automation can drop trailing newlines in typed text; use separate Return key presses.
- T4 is done and live: members, roles, link setting, Share dialog. 56 tests. The two-owners race was checked on Neon (5 of 5 kept one owner).
- After adding exports to `viewsets.ts`, restart the dev server: hot reload once served a stale module.
- T5 is done and live: `.txt` up to 1 MB, `.md` up to 256 KB (user approved the lower cap). 85 tests pass.
- Known limit for SUBMISSION.md: crafted Markdown (long runs of unmatched `*` or `[`) can stall the parser even under 256 KB; the documents route has `maxDuration: 15`. A real fix is parsing in a worker with a timeout.
- marked's `walkTokens` is quadratic; the converter uses its own loop. Time hostile inputs in separate processes with a hard stop: test timeouts cannot interrupt a busy parser.
- Share-by-email is live (migration 0002 `users.is_demo`; `POST accesses` takes `email`; login takes `userId` for demo users or `email`). 90 tests pass.
- Owners can share and delete from each "My documents" row (`DELETE /api/documents/[id]`, permanent). 94 tests pass.
- T7 documents are written; setup steps were checked in a clean copy. Left: user records the video and fills VIDEO_URL.txt, Drive folder (ask before uploading), optional T6.
- T9 is done and live: Google sign-in (102 tests). `users.google_sub` (migration 0003) is the identity, never the email. Email-only sign-in was removed because it would have opened Google accounts to anyone. Needs `GOOGLE_CLIENT_ID` in `.env.local` and Vercel; without it the button is hidden.
- Only Gmail and Workspace (`hd`) accounts are accepted: Google is not authoritative for other addresses.
- Public app name is "Collab Docs". `permissions.ts` (T4) and the login/id checks in `serializers.ts` (T3) were written early because T2 needed them.
- The comment-only route files for link configuration and accesses were removed because they break `next build`. T4 creates them.
- Node 24: run `nvm use` in each new shell. The first commit is on `main`; the remote is the private GitHub repo `18Badenm/collab-docs`.
- Current task state is in `agent/`, not here.

## Role and working rules

You are a Principal Software Engineer. Write secure, testable, maintainable, production-ready code.

- Plan first and wait for the user's approval before writing code.
- Verify that libraries, methods and files exist before using them. If unsure, stop and ask.
- DRY and KISS. No unnecessary dependencies.
- Explicit typed errors. Never swallow errors, mask failures with fallbacks, or show stack traces to users. Sanitize all input.
- No TODOs or placeholders in production code. Comment-only stubs are fine in the skeleton step only.
- Write tests alongside code. Assert exact state changes, such as database rows, not just "does not throw".
- Show complete functions or files, and say where each snippet goes.
- Pause after each stage and give the user a short manual test checklist.

Working folder: `/Users/mia/tech/googledoc`. The path in the original brief, `/Users/mia/tech /document`, does not exist.

## The assignment

Ajaia take-home: a lightweight collaborative document editor inspired by Google Docs.
Timebox 4-6 hours. Priority: the smallest scope that works end to end, deployed.

### Core requirements

1. **Documents:** create, rename, edit in the browser, save and reopen. Bold, italic, underline, headings, bulleted and numbered lists, paragraphs, and an "Insert page break" button (not automatic pagination).
2. **File upload:** import `.txt` or `.md` into a new editable document. State the supported types in the UI and README.
3. **Sharing:** a document owner, a way to grant another user access, a shareable link, and visibly separate "My documents" and "Shared with me". Seeded users or mocked auth are fine.
4. **Persistence:** documents, formatting and sharing data survive a refresh.

### Also required to submit

- Live deployment URL
- `README.md` with local setup and run instructions, supported upload types, and a "Manual testing" section
- `ARCHITECTURE.md`
- `AI_WORKFLOW.md`: tools used, where AI helped, what the user changed or rejected, how it was verified
- `SUBMISSION.md`: what is included, what is incomplete, what comes next
- Basic validation and error handling, and at least one meaningful automated test
- Walkthrough video (3-5 min) URL in a text file. The user records it; the agent drafts the script.
- Test accounts for reviewing sharing; screenshots if setup needs extra steps
- One Google Drive folder with all of it. Ask the user before uploading or sharing anything.

### Submission details from the official assignment

- The Drive folder must contain the **source code** itself. Leave out `node_modules`, `.next`, `.env*` (keep `.env.example`), `.claude` and local database files.
- The submission form needs the Drive link, the live URL, a **required public video link**, and a Markdown write-up of at most 1000 lines.
- Check the Drive folder, live URL and video in a private window, signed out. Reviewers must not need an account, a payment or an access request.
- `ARCHITECTURE.md` is short and explains what was prioritized and why.
- `AI_WORKFLOW.md` covers which tools, where AI materially sped up work, what output was changed or rejected, and how correctness, **UX quality** and reliability were verified. Say that the structure follows La Suite Docs (MIT).
- `SUBMISSION.md` lists exactly what is included, what works, what is incomplete, and what to build with **another 2-4 hours**.
- The video covers five things: main user flow, what works end to end, what was deprioritized, key implementation decisions, how AI supported the work.
- Reviewers judge product judgment as much as code: deliberate scope cuts, explained clearly.

### Required versus our additions

Not required by the assignment: page breaks, the shareable link, and reader/editor roles (it lists role-based permissions as optional stretch). The user asked for all three. Never let them delay the core.

### Out of scope

Real-time co-editing, comments, version history, real sign-up, folders, images, `.docx`, document deletion.
List deletion under "what comes next".

### Checkpoints (elapsed)

- 0:45 skeleton deployed and reading/writing the database
- 1:30 formatting and page break survive refresh
- 2:00 sharing works and a user without access is blocked
- 2:20 import works
- 2:45 tests pass
- 3:30 docs and video done

If behind, drop page breaks first.

**Time check, 2026-12-29:** the assignment page showed "Time remaining: 208:50". If that is minutes, about 3 h 28 min were left before any code existed, so the checkpoints above leave no buffer. Proposed schedule from that moment, approved by the user:

- 0:15 stubs reviewed
- 0:50 skeleton deployed
- 1:25 editor
- 1:50 sharing
- 2:05 import
- 2:25 tests pass
- 2:55 docs and Drive folder
- 3:10 video recorded, then about 18 minutes of buffer

Proposed cut order: page breaks, then changing a member's role (keep add and remove), then the Playwright test (check that flow by hand instead).

## Stack

| Piece | Version checked | Note |
|---|---|---|
| Node | 24 (nvm offers 24.24.0) | The Mac has 20.20.1. Vitest 5 needs 22.12+, and Vercel's version list shows 22, 24 and 26, not 20. |
| Next.js, Pages router | 16.5.3 | A minimal page builds with TypeScript 7.1.2 and with 5.9.3 |
| TypeScript | 7.1.2 | |
| React | 19 | |
| Tiptap: `core`, `pm`, `react`, `starter-kit`, `markdown` | 3.35.3 | Keep all on the same version |
| `pg` | 8.23.1 | Used for Neon instead of `@neondatabase/serverless`: simple transactions |
| `@electric-sql/pglite` | 0.6.4 | Local development and tests only |
| `zod` | 4.6.7 | |
| `jose` | 6.3.1 | Signed httpOnly cookie |
| `vitest` | 5.1.2 | If the user stays on Node 20, use 4.1.12 |
| `@playwright/test` | 1.66.1 | |

Plain SQL, no ORM. Deploy on Vercel with Postgres on Neon. No upload library: Node parses multipart with `new Request(...).formData()`.
The Vercel CLI is not installed; use `npx vercel`.

## Design: follow La Suite Docs

Reference: https://github.com/suitenumerique/docs (MIT). Reviewed at commit `33e3ed4732ed039d87c0b08084a1e4328b314829`.
Clone it outside this repo. Mirror its structure and naming. It is Django plus Next.js; we build one Next.js app.

- Docmost (AGPL-3.0) has a page break node: ideas only, never copy its code.
- Do NOT open or copy other people's GitHub submissions of this assignment.

What La Suite does, as read in its code:

- `core/choices.py`: roles are ordered, and `max` picks the highest. We use only reader, editor and owner.
- `core/models.py` `get_abilities`: takes the named role, then raises it to the link role if the link is open to signed-in users.
- `viewsets.py` `retrieve`: records one link trace per user and document on first open.
- `viewsets.py` `get_queryset`: lists documents with a named access, plus traced documents whose link is not restricted.
- `viewsets.py` `perform_create`: creates the document and its owner access in one transaction.
- `link_configuration`: a PUT that only owners (and their administrators) may use.
- Its page break comes from BlockNote, a different editor, so we write our own small Tiptap node.

## Data model

- `users`: seeded. Suggested names: Alice, Bob, Carol.
- `documents`: UUID id, title, content (jsonb), version, `link_reach`, `link_role`, timestamps.
- `document_accesses`: document, user, role. Unique per document and user. Ownership is a role here, not a column on `documents`.
- `link_traces`: document, user. Unique per document and user.

`link_reach` is `restricted` or `authenticated` (default `restricted`). `link_role` is `reader` or `editor` (default `reader`), ignored while restricted.
The shareable link is the document URL, `/docs/[id]`.

## Behaviour

- Effective role = the highest of the named role and the link role.
- "My documents" = role is owner. "Shared with me" = named reader or editor, plus traced documents whose link is still open. No duplicates.
- When a link goes back to restricted, link visitors lose access and the document leaves their list.
- Opening a link signed out goes to login, then back to the document. Only redirect to paths inside the app.
- Login is Google sign-in plus a seeded-user picker for reviewers. Use only dummy data with the demo users.
- Only owners change link settings and members. The last owner cannot be removed or demoted.
- Content saves carry a version. Update with `WHERE id = $1 AND version = $2`; no row updated means a conflict.
- Renaming changes only the title and does not touch the version, so it cannot conflict with autosave.
- The browser sends one save at a time.
- On a conflict or lost access mid-edit: stop autosaving, keep the text on screen, explain what happened.
- The "Copy link" button goes in `DocShareModal.tsx`.

### Status codes

| Case | Status |
|---|---|
| Not signed in (API) | 401 |
| No access, unknown document, or malformed document id | 404 |
| Has access but not allowed, such as a reader editing | 403 |
| Stale save, or member already added | 409 |
| Invalid input, unknown user, or nesting too deep | 400 |
| Empty file | 400 |
| File over 1 MB, or editor JSON over 3 MB | 413 |
| Wrong file type | 415 |
| File is not valid UTF-8, or has unsupported content | 422 |

## Traps found by testing: do not relearn these

1. **Tiptap's schema check is not enough.** `Node.fromJSON` plus `check()` silently drops unknown attributes and accepts `javascript:` links and heading level 99. `serializers.ts` must check every node, mark, attribute and link itself.
2. **Deep nesting overflows the stack** in that check (20,000 levels did). Enforce a depth limit first, without recursion.
3. **Links:** allow only http, https and mailto. The Markdown parser keeps `javascript:` links. On import, strip the link and keep its text. On save, reject with 400.
4. **Relative Markdown links** such as `./b.md` are also stripped to text. Document this in the README.
5. **Tables, images, task lists and footnotes** are dropped or mangled. Detect them from the lexer tokens (`manager.instance.lexer(src)` with `walkTokens`) and reject by name before converting. Token signs: `table`, `image`, `list_item` with `task`. Footnotes (`[^1]: note`) parse as an ordinary link with href `note`; find a reliable way to detect them.
6. **`++underline++` is not parsed**, but `<u>` is. Other raw HTML tested (`script`, `table`, `img`, `a`, `div`) came through as plain text.
7. **An empty Markdown file** converts to an invalid document. Handle it before converting.
8. **JSON grows on import:** 1.9x for prose, 13x for bold words, 23x for short lists. One 3 MB limit covers imports and saves. Next's default body limit is 1 MB, so raise it on the update route. Vercel's default is 4.5 MB for requests and responses.
9. **Postgres rejects NUL characters and broken Unicode** (lone surrogates) in text and jsonb. Reject them in titles, saves and imports with a specific error.
10. **A malformed UUID** makes Postgres throw `22P02`. Validate the id first and return 404.
11. **Last-owner race:** lock the document row (`SELECT ... FOR UPDATE`) while changing accesses. PGlite has one connection and cannot reproduce this; check it against Neon.
12. **PGlite in Next:** keep one instance on `globalThis`, loaded with a dynamic import. This worked across API routes in a production build, and data in a folder survived a restart. Do not open the same folder from two processes at once, so stop the dev server before running migrations.
13. **Production without `DATABASE_URL`** must fail to start, never fall back to PGlite.
14. **Invalid UTF-8:** `new TextDecoder('utf-8', { fatal: true })` throws a `TypeError`.
15. **StarterKit 3.35.3 already includes** link, underline, lists, headings, strike, code, code block, blockquote and horizontal rule. Keep the extra ones on import, without toolbar buttons.

### Not verified yet

- The Neon connection and the Vercel deployment. They need the user's accounts.
- The editor in a real browser. Check whether Tiptap adds an empty last paragraph when a document opens, which could trigger an unwanted save.
- Next's `immediatelyRender: false` setting for Tiptap with server rendering: check the docs before use.

## File tree

```
src/
  pages/                            routes only
    _app.tsx  globals.css  index.tsx  404.tsx  500.tsx
    login/index.tsx                 seeded-user picker
    docs/[id]/index.tsx             editor page and shareable link
    api/
      auth/login.ts  auth/logout.ts
      users/index.ts                people you can share with
      documents/index.ts            list, create, create from file
      documents/[id]/index.ts       retrieve, update
      documents/[id]/link-configuration.ts
      documents/[id]/accesses/index.ts
      documents/[id]/accesses/[accessId].ts
  backend/
    core/
      choices.ts                    roles, link reach, highest role
      models.ts                     all SQL queries
      db.ts                         pg for Neon, PGlite locally, transactions
      errors.ts                     typed errors with a status and safe message
      authentication.ts             sign and verify the session cookie
      api/handler.ts                method routing, auth, error-to-JSON mapping
      api/viewsets.ts               one function per API action
      api/serializers.ts            zod checks and the editor JSON allowlist
      api/permissions.ts            role to abilities
      services/converter-service.ts .txt and .md to editor JSON
      migrations/0001_initial.sql
    demo/seed.sql                   three users, safe to run twice
  frontend/
    api/fetchApi.ts                 fetch wrapper with a typed error
    features/auth/components/UserPicker.tsx
    features/docs/doc-editor/components/DocEditor.tsx
    features/docs/doc-editor/components/Toolbar.tsx
    features/docs/doc-editor/extensions.ts     schema shared by browser and server
    features/docs/doc-editor/page-break.ts
    features/docs/doc-editor/hook/useSaveDoc.ts
    features/docs/doc-header/components/DocTitle.tsx
    features/docs/doc-management/NewDocButton.tsx  ImportButton.tsx  api.ts  types.ts
    features/docs/doc-share/components/DocShareModal.tsx  DocVisibility.tsx  DocShareMember.tsx
    features/docs/docs-grid/components/DocsGrid.tsx  DocsGridItem.tsx
scripts/migrate.ts                  run migrations, then the seed
tests/                              see the test list
e2e/sharing-flow.spec.ts
README.md  ARCHITECTURE.md  AI_WORKFLOW.md  SUBMISSION.md  VIDEO_SCRIPT.md  VIDEO_URL.txt  .env.example
```

## Test list

Vitest runs against a real PGlite database and checks rows after each action.

- `documents/create`: creates the document and an owner access row; signed out gives 401 and no rows
- `documents/create_with_file`: `.md` keeps headings, bold and lists; `.txt` keeps paragraphs; wrong type, too large, invalid UTF-8, empty, NUL character, and JSON over 3 MB each give their own error and no rows
- `documents/retrieve`: owner and named reader succeed; unrelated user gets 404 and no trace; link visitor gets one trace after two visits; malformed id gives 404
- `documents/update`: formatting and page break come back identical and the version rises by one; stale version gives 409 with the row unchanged; reader 403; unrelated user 404; link editor succeeds; unknown node, unknown attribute, bad heading level, unsafe link, too deep, and NUL give 400 with the row unchanged; over 3 MB gives 413; rename changes only the title; blank or too long title rejected
- `documents/list`: owned and shared are separated, no duplicates; a traced document disappears once the link is restricted
- `documents/link_configuration`: owner can change it; editor gets 403; invalid values rejected
- `documents/document_accesses`: owner adds, changes and removes a member; non-owner cannot; duplicate member 409; unknown user 400
- `models_document_accesses`: one role per user per document; last owner protected; effective role is the highest
- `services_converter_services`: unsafe and relative links stripped with text kept; tables, images, task lists and footnotes rejected by name
- `authentication`: tampered or expired cookies rejected; login redirects only inside the app
- `db`: production without `DATABASE_URL` refuses to start
- `e2e/sharing-flow`: Alice formats and shares, Bob sees it under "Shared with me", Carol gets 404, all of it survives a refresh; losing access mid-edit keeps the text on screen

## Steps

1. Comment-only stubs and `it.todo` tests. Stop for the user's review.
2. Skeleton: database, login, create and list. Migrate and seed Neon, then deploy.
3. Editor, saving, page break.
4. Sharing.
5. Import.
6. Playwright test and fixes.
7. Docs, video script, Drive folder.

## Needed from the user

- Approval of this plan, including Node 24 and `git init`.
- For step 2: a Neon project and a Vercel login. The user puts the connection string in `.env.local` and Vercel's settings. Never ask for secrets in chat, and never write them to this file, `agent/`, or git.

## Manual testing

- `npm run dev`, then http://localhost:3000. Local data lives in PGlite, so no account is needed.
- Each browser holds one signed-in user. Use a normal and a private window to be two users at once.
