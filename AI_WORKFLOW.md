# AI workflow

## Tools

Claude Code in the Claude desktop app: Claude Opus 5.6 for planning and checking the plan, Claude Sonnet 5.6 for most of the implementation. Its built-in browser was used to click through the app.

## How I directed it

- Gave a written brief first: role, rules, stack, structure, checkpoints, and a requirement to **plan and wait for approval** before code.
- Named La Suite Docs as the design reference and ruled out reading other submissions of this assignment.
- Asked for the plan to be re-validated before approving, then compared with the official assignment.
- Reviewed comment-only stubs and test names before any implementation.
- Built in stages: skeleton, editor, sharing, import. I set up the Vercel and Neon accounts and secrets myself.
- Asked for a handoff document and a shared log so that work could be picked up without the chat history.

## Where AI materially sped up the work

- Reading La Suite's permission and sharing code and mapping it to a small design.
- Testing library behaviour before relying on it.
- Writing the database tests alongside each feature, and checking the live site with scripts.

## What was changed or rejected

- The plan's first version: re-validation found ten gaps, including that Tiptap's schema check accepts unsafe links.
- Markdown size: the brief said 1 MB. Testing showed the parser is too slow on large formatted paragraphs, so I approved 256 KB for `.md`.
- A paragraph-length limit meant to solve that was dropped: it did not bound the worst case. I stopped a stress test that was running too long.
- The Markdown library's token walker was replaced after it took seconds on long lists.
- The public name was changed from the company's name, so a demo does not look like an official product.
- Sharing started as a fixed list of demo users. I tried it, could not share with another address, and asked for sharing by email. Signing in with only an email address was then replaced by Google sign-in, because anyone could have typed someone else's address. I also asked for Share and Delete on the home page.
- I rejected the first visual design and asked for a much simpler, minimal one. A second AI session restyled the pages; the sessions coordinated through a shared log.
- One AI session advised submitting without Google sign-in, because demo users meet the assignment and it adds setup. I kept it, because I wanted real accounts stored in the database. The demo users stayed, so reviewers do not need a Google account.

## Verification

- **Correctness:** 102 automated tests against a real Postgres engine, asserting stored rows; type check and production build.
- **Live checks:** scripted sign-in, access control, saving, stale save, unsafe link, sharing and import. Two owners removing each other at once was tried five times on Neon; one owner remained each time.
- **UX:** clicked through editing, renaming, the conflict warning, the Share dialog, the reader view and the Import button in a browser. I tested Google sign-in with my own account, locally and on the live site.

## Not verified

- Printing page breaks, the Copy link button, and removing someone while they are typing were not tested by hand. Phone width was checked for layout only.
- There is no automated browser test.
