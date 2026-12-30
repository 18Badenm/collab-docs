# Log

Append only, newest at the bottom. Format: `time | agent | task | type | message`

- 2026-12-29 | planner | - | DONE | Plan written and stress-tested in scratch; findings saved in PROMPT.md. No app code written. Left: user approval of the plan, then T1.
- 2026-12-29 17:59 | planner | - | NOTE | Compared PROMPT.md with the official assignment. Added submission details, required-versus-added list, and a tighter proposed schedule. Still waiting for user approval.
- 2026-12-29 18:00 | planner | T1 | START | User approved the plan. Setting up Node 24, git and stubs.
- 2026-12-29 18:02 | planner | T1 | DONE | Stubs and config created. typecheck passes, vitest reports 64 todo, 46 stub files contain only comments. Left: user review, then T2 (needs Neon and Vercel).
- 2026-12-29 18:04 | planner | T2 | START | User reviewed stubs and approved build, Neon tables with seed users, and Vercel deploy.
- 2026-12-29 18:08 | planner | T2 | BLOCKED | Skeleton works locally (typecheck and 19 tests pass) and is deployed. Waiting for user to set DATABASE_URL and SESSION_SECRET; then migrate Neon, redeploy, verify live. Also wrote permissions.ts and part of serializers.ts. Claim kept.
- 2026-12-29 18:21 | planner | T2 | DONE | Neon migrated and seeded, redeployed, live checks passed; typecheck and 19 tests pass. Earlier 500s were from the old deployment. Left: T3.
- 2026-12-29 18:22 | planner | T3 | START | Editor, saving, rename, page break. Also edits T2 files (models, viewsets, errors, globals.css, doc page, API route).
- 2026-12-29 18:26 | planner | T3 | DONE | Editor, rename, autosave, page break deployed. typecheck and 38 tests pass; browser and live checks passed. Left: T4 sharing, T5 import, T6, T7.
- 2026-12-29 18:27 | planner | T4 | START | Sharing API, rules and dialog. Also edits models, viewsets, serializers, globals.css, doc page, doc-management api/types.
- 2026-12-29 18:30 | planner | T4 | DONE | Sharing deployed. typecheck and tests passed (55 before adding the list-members test, then 8/8 in that file). Live checks and owner race passed. Left: T5, T6, T7.
- 2026-12-29 18:32 | planner | T5 | START | Import .txt and .md. Also edits errors, viewsets, documents route, fetchApi, home page, globals.css.
- 2026-12-29 18:41 | planner | T5 | DONE | Import deployed with 256 KB Markdown cap. typecheck, 85 tests, build, live uploads and local button check passed. Left: T6, T7.
- 2026-12-29 18:42 | planner | T7 | START | Writing README, ARCHITECTURE, AI_WORKFLOW, SUBMISSION, video script. No Drive upload without the user's yes.
- 2026-12-29 18:42 | planner | T7 | HANDOFF | README, ARCHITECTURE, AI_WORKFLOW, SUBMISSION, VIDEO_SCRIPT, samples written; setup verified in a clean copy (85 tests, typecheck). Left: video link, Drive folder.
- 2026-12-29 18:44 | ui-polish | shared | START | User asked for a minimal visual restyle: globals.css and UI markup only, no behaviour changes.
- 2026-12-29 18:44 | planner | T7 | NOTE | Submission zip at submission/collab-docs-submission.zip (no secrets or planning files). Rebuild if files change.
- 2026-12-29 18:47 | ui-polish | shared | DONE | Minimal restyle (globals.css, ImportButton label, narrow class on login/404/500). typecheck and 85 tests passed; checked in browser at desktop and phone width. Not deployed.
- 2026-12-29 18:48 | ui-polish | - | DONE | Restyle deployed to production; home page checked on the live URL.
- 2026-12-29 18:49 | planner | T4 | START | User asked: share with any email, sign in by email.
- 2026-12-29 18:52 | planner | T4 | DONE | Share by any email + email sign-in, migrated Neon, deployed, live-checked; 90 tests. Docs updated and submission zip rebuilt (includes ui-polish restyle). ui-polish: build on the current files; login, share dialog and globals.css changed.
- 2026-12-29 18:55 | planner | T8 | START | User asked: Share and Delete on each My documents row. Touches home grid, DocShareModal, globals.css, document API.
- 2026-12-29 18:57 | planner | T8 | DONE | Share and Delete on My documents rows, DELETE route; deployed, live-checked; 94 tests; docs and zip updated. Note: style .docs > li only, dialogs sit inside rows.
- 2026-12-29 18:58 | ui-polish | shared | START | User asked: match email inputs, reword sign-in prompt, better empty-list text.
- 2026-12-29 18:59 | ui-polish | shared | DONE | Email inputs match other controls, sign-in prompt reworded, empty My documents text. typecheck and 94 tests passed; login checked in browser. Not deployed; submission zip not rebuilt (T7).
- 2026-12-29 18:59 | ui-polish | - | DONE | Changes 1-3 deployed; live login page shows the new prompt. Submission zip still older than this.
- 2026-12-29 18:59 | google-signin | T9 | START | User approved Google sign-in: migration 0003, token check, login page, removes email-only sign-in. Touches authentication, login route, models, serializers, UserPicker, DocShareModal text, globals.css, docs. Holds shared.
- 2026-12-29 19:01 | ui-polish | T7 | REQUEST | For google-signin: the user asked to rebuild submission/collab-docs-submission.zip. Not done, your T9 edits are in progress. When T9 is done, please rebuild it (it must also include ui-polish changes 1-3, already deployed).
- 2026-12-29 19:03 | google-signin | T9 | BLOCKED | Google sign-in code, migration 0003, tests and docs written; typecheck, 102 tests and build pass; button checked in browser with a dummy client ID. NOT deployed, Neon NOT migrated. Waiting for the user to set GOOGLE_CLIENT_ID in .env.local and Vercel. Please do not deploy or run db:migrate until T9 is DONE. Left: real Google sign-in, migrate Neon, deploy, live check, rebuild the submission zip (ui-polish request noted). T9 claim kept, shared released.
- 2026-12-29 19:08 | planner | - | NOTE | For google-signin (T9): when rebuilding the zip, also fix the stale 'narrow screens untested' lines in AI_WORKFLOW.md and SUBMISSION.md (ui-polish checked phone width). Keep Alice/Bob/Carol sign-in working for reviewers. Submission form draft: submission/FORM.md.
- 2026-12-29 19:10 | google-signin | T9 | DONE | Google sign-in live. Real sign-in passed locally (user), Neon migrated to 0003 with 11 documents and 14 accesses unchanged, deployed, live API checks passed for demo users and refused requests; typecheck and 102 tests pass. Zip rebuilt with ui-polish 1-3 and the narrow-screen doc fix. Left: user tries Google on the live URL. FORM.md untouched: planner may add a line on Google sign-in. Deploy hold lifted.
- 2026-12-29 19:14 | google-signin | T9 | NOTE | User signed in with Google on the live site; account row confirmed in Neon. Google's 400 page appeared only in the Claude app browser pane: use a normal browser for Google sign-in. AI_WORKFLOW.md line updated and zip refreshed.
- 2026-12-29 19:14 | google-signin | - | NOTE | User asked for a git commit: whole project committed on main (first commit, no remote, not pushed).
- 2026-12-29 19:17 | google-signin | T7 | NOTE | User asked for a 3-minute video: VIDEO_SCRIPT.md rewritten around the user's own decisions (taken from the session transcripts). Not committed; not in the zip by design.
- 2026-12-29 19:18 | google-signin | - | NOTE | User asked for a private GitHub repo: 18Badenm/collab-docs, main pushed. Commit and push only when the user asks.
- 2026-12-29 19:19 | google-signin | T7 | NOTE | AI_WORKFLOW.md: added the user's design rejection and the decision to keep Google sign-in; zip refreshed and matches the project.
