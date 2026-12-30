# Collab Docs

A lightweight collaborative document editor: create, format, import, share.

**Live:** https://collab-docs-delta-puce.vercel.app

## Test accounts

Sign in with Google, or pick a demo user on the login screen. Demo users have no password.

| User | Email |
|---|---|
| Alice | alice@example.com |
| Bob | bob@example.com |
| Carol | carol@example.com |

Anyone can sign in as a demo user, so use dummy data only with them.

**Your own account:** use **Sign in with Google** with a Gmail or Google Workspace account. Other Google accounts are refused, because Google cannot confirm who owns those addresses. If a document was shared with your address, it is waiting under "Shared with me". No email is sent.

To be two users at once, use a normal window and a private window.

## Features

- Create, rename, edit, autosave, reopen and delete documents (owners only, with a confirmation)
- Bold, italic, underline, paragraphs, headings 1-3, bulleted and numbered lists, page breaks
- Import `.txt` or `.md` as a new document
- Share with any email address as reader, editor or owner, or open a link to any signed-in user
- Separate "My documents" and "Shared with me" lists, with Share and Delete on each of your own

## Supported upload types

| Type | Limit | Notes |
|---|---|---|
| `.txt` | 1 MB | One paragraph per line. UTF-8. |
| `.md` | 256 KB | Headings, emphasis, `<u>`, lists, links, quotes and code. UTF-8. |

- Markdown with **tables, images, task lists or footnotes** is refused with a message naming the problem.
- Only `http`, `https` and `mailto` links are kept. Other links, including relative ones like `./page.md`, are removed and their text stays.
- `.docx` is not supported.

A sample file is in [samples/demo.md](samples/demo.md).

## Run locally

Requires Node 24. No database account is needed: without `DATABASE_URL` the app uses PGlite (Postgres running in-process, stored in `.pgdata/`).

```bash
nvm use
npm install
printf 'DATABASE_URL=\nSESSION_SECRET=%s\n' "$(openssl rand -base64 32)" > .env.local
npm run db:migrate
npm run dev
```

Open http://localhost:3000. The `printf` line overwrites any existing `.env.local`.

The demo users work straight away. For Google sign-in, create a **Web application** client in the [Google Cloud Console](https://console.cloud.google.com/auth/clients), add `http://localhost` and `http://localhost:3000` as authorized JavaScript origins, and set `GOOGLE_CLIENT_ID` in `.env.local`. No client secret is needed.

To use Postgres instead, set `DATABASE_URL` in `.env.local` and run `npm run db:migrate` again. Stop the dev server before migrating a PGlite database.

## Tests

```bash
npm test
npm run typecheck
```

Tests run against an in-memory Postgres and assert the stored rows. No setup is needed.

## Manual testing

1. As Alice, create a document, format it, insert a page break and rename it. Refresh: everything remains.
2. Import `samples/demo.md`, then try a PDF and read the error.
3. Click **Share** and add `bob@example.com` as a reader. As Bob, open it under "Shared with me": it is read-only.
4. Copy the link and open it as Carol: "Page not found".
5. As Alice, set link access to "Anyone signed in". Carol can now open it.
6. Open one document in two tabs and type in each: the second tab warns instead of overwriting.
7. Share a document with a Gmail address, then sign in with that Google account: it is under "Shared with me".

## Deploy

1. Create a Vercel project and connect a Neon Postgres database, which sets `DATABASE_URL`.
2. Add `SESSION_SECRET` (at least 32 random characters) to the Vercel project.
3. For Google sign-in, add `GOOGLE_CLIENT_ID` too, and add the site's address to the client's authorized JavaScript origins.
4. Put the same `DATABASE_URL` in `.env.local` and run `npm run db:migrate`.
5. Run `npx vercel deploy --prod`.
