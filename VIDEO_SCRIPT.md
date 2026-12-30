# Walkthrough script (3 minutes)

Lines in quotes are what to say. Put them in your own words. The assignment asks for 3-5 minutes, so do not finish under 3:00.

## Set up before recording

- Use your normal browser, not the Claude app's browser pane.
- **Window 1:** signed in with Google. Have a document called "Demo plan" ready, with a heading, some bold text, a list and a page break. Share it with `bob@example.com` as a **Reader**.
- **Window 2 (private):** signed in as Bob, on the home page.
- Have `samples/demo.md` ready to pick.

## 0:00 What it is

*Show: home page in window 1.*

> "Hi, I'm Mia. This is Collab Docs, a small document editor inspired by Google Docs. I aimed for four things that work end to end: editing, importing, sharing and saving."

## 0:15 Edit and import

*Do: open "Demo plan", type a line, make it bold, wait for "Saved", refresh. Go home and import `samples/demo.md`.*

> "It saves as I type. When I refresh, the text, formatting and page break are still there. I can also import a text or Markdown file as a new document. If a file has something we can't support, like a table, it's refused with a reason, so nothing disappears silently."

## 0:55 Sharing

*Do: click **Share** on "Demo plan" and show Bob as Reader. Switch to window 2 and open it from "Shared with me". Back in window 1, change Bob to Editor. Refresh window 2 and type.*

> "I own this document, and Bob is a reader. He finds it under 'Shared with me', and it's read-only. I make him an editor, and now he can type. The server checks those permissions, not just the buttons. Someone without access gets 'page not found'."

## 1:35 Decisions and what I left out

*Show: the document stays on screen.*

> "It's one Next.js app with a Postgres database, and the sharing model follows La Suite Docs, an open-source editor. I left out live co-editing, comments and version history. Instead, if two people edit at once, the second save gets a warning instead of overwriting the first. Next, I'd add a browser test and a trash for deleted documents."

## 2:10 How I worked with AI

*Show: `PROMPT.md` or `agent/LOG.md`.*

> "Claude Code wrote the code. My job was to direct it. I gave it a detailed brief, and it had to plan and wait for my approval. Before I approved, I made it check its own plan, and that turned up ten gaps. I also had the agents keep a shared log so they wouldn't collide.
>
> Then I used the app and pushed back. I didn't like the first design, so I had it simplified. I couldn't share with a new email address, so I had that fixed. An agent advised me to leave out Google sign-in, but I kept it, because I wanted real accounts saved in the database."

## 2:50 How it was checked

*Show: the live home page.*

> "It has 102 automated tests, and I tested Google sign-in myself on the live site. Reviewers can use Alice, Bob or Carol without an account. Thanks for watching."
