# Submission

**Live product:** https://collab-docs-delta-puce.vercel.app
**Test accounts:** Alice, Bob, Carol (chosen on the login screen, no passwords). You can also sign in with a Gmail or Google Workspace account.
**Video:** see `VIDEO_URL.txt`

## Included

| Item | Where |
|---|---|
| Source code | `src/`, `scripts/`, `tests/`, config files |
| Setup and run instructions | `README.md` |
| Architecture note | `ARCHITECTURE.md` |
| AI workflow note | `AI_WORKFLOW.md` |
| Video link | `VIDEO_URL.txt` |
| Sample import file | `samples/demo.md` |

## Working

- Sign in with Google, with accounts stored in Postgres
- Create, rename, edit, autosave, reopen and delete
- Bold, italic, underline, headings, lists, page breaks
- `.txt` and `.md` import with specific errors
- Sharing with reader, editor and owner roles; link access; separate owned and shared lists
- Data and formatting persist in Postgres
- Conflict detection instead of silent overwrite

## Incomplete or limited

- No automated browser test; `e2e/sharing-flow.spec.ts` describes the intended flow but contains no code.
- The demo users have no passwords. Sharing sends no email, and only Gmail and Google Workspace accounts can sign in with Google.
- Deleting is permanent; there is no trash or undo.
- No real-time co-editing; a conflicting save asks you to reload.
- `.md` is limited to 256 KB. Crafted Markdown can still stall the parser until the 15 second limit.
- A page break inserted inside a list stays inside the list.
- Printing page breaks is untested, and phone width was checked for layout only.

## Next, with another 2-4 hours

1. The browser test for the sharing flow.
2. A trash with restore for deleted documents.
3. Parse Markdown in a worker thread with its own timeout, then raise the limit.
4. Export to Markdown or PDF.
