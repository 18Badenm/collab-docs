# Walkthrough script (about 4 minutes)

## Before recording

- Live site open in a normal window (Alice) and a private window (signed out).
- `samples/demo.md` and any PDF ready to pick.

## 0:00 Intro

> "This is Collab Docs, a small collaborative editor. I focused on four things working end to end: editing, import, sharing and persistence."

## 0:20 Create and edit (as Alice)

Sign in as Alice. **New document**. Rename it "Demo plan". Type a heading, bold, italic and underlined words, a bulleted and a numbered list. **Insert page break**, type a line. Wait for "Saved", then refresh.

> "Edits autosave, and after a refresh the title, formatting and page break are all still there."

## 1:15 Import

Home. Import `samples/demo.md`. Then import the PDF.

> "Text and Markdown files become editable documents. Anything unsupported gets a specific message. I refuse files with tables or images rather than silently losing content."

## 1:45 Sharing

Open "Demo plan". **Share**, type `bob@example.com`, add as Reader. In the private window sign in as Bob and open it from "Shared with me". Show it is read-only. Change Bob to Editor, refresh Bob, type.

> "Owned and shared documents are listed separately. Roles are enforced on the server, not just hidden in the interface."

Copy the link. Sign out in the private window, sign in as Carol, paste it: page not found. As Alice set **Anyone signed in**. Refresh as Carol.

> "Without access you get 'not found', so the app doesn't reveal that the document exists. Opening link access lets Carol in."

## 2:50 Conflict safety

Open the same document in two Alice tabs. Type in one, wait, then type in the other.

> "There is no live co-editing, so every save carries a version. A stale tab is warned and keeps its text instead of overwriting."

## 3:15 Decisions and cuts

> "It's one Next.js app on Postgres. The access model follows La Suite Docs, an open-source editor. I store editor JSON and check every node and link on the server. I left out real-time editing, comments, history and Word files. People sign in with Google; the demo users have no passwords and are only there for reviewers. Next I'd add a browser test and a trash, so deletes can be undone."

## 3:45 AI workflow

> "I used Claude Code. I made it plan and wait for approval, re-check its plan, and show me stubs before writing code. Checking paid off: the editor library's own validation accepts unsafe links, and the Markdown parser was far too slow on some files, so I lowered that limit. I verified with 102 automated tests, scripted checks on the live site, and clicking through it."
