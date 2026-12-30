# Architecture

One Next.js app (Pages router, TypeScript) with Postgres. Tiptap is the editor. Deployed on Vercel with Neon.

```
src/pages/       routes; API handlers are thin
src/backend/     choices, models (SQL), viewsets (actions), serializers (validation), permissions
src/frontend/    components by feature
```

The layout and naming follow [La Suite Docs](https://github.com/suitenumerique/docs) (MIT), a Django and Next.js editor. Its access model is reused; no code is copied. The page break node is our own.

## Data

`users`, `documents` (content as `jsonb`, a version, link settings), `document_accesses` (role per user) and `link_traces` (who opened a link).

- **Ownership is a role**, not a column, so there can be several owners and one rule for access.
- **Effective role** is the highest of the named role and the link role.
- **Link traces** put a document in "Shared with me" only while its link stays open.

## Priorities

1. **No lost work.** Each save names the version it edited. A stale save gets a conflict, and the typed text stays on screen. Autosave sends one request at a time.
2. **Access enforced on the server.** No access returns 404, the same as a missing document. A reader who writes gets 403. The last owner cannot be removed, checked under a row lock.
3. **Stored content is trusted only after checking.** Editor JSON is stored, never HTML. Only known nodes, marks and attributes are accepted, with size and depth limits and safe links. Tiptap's own schema check accepts `javascript:` links, so it is not enough.
4. **Import that refuses rather than damages.** The Markdown parser drops tables and images, so those files are rejected by name.
5. **Small footprint.** Plain SQL, no ORM, no upload library. PGlite gives a real database for local runs and tests.

## Deliberately left out

Real-time co-editing, comments, version history, folders, images, `.docx` and a trash for deleted documents. Real-time editing is the largest of these; version checks give safe behaviour without it at a fraction of the cost.

## Trade-offs

- Sign-in uses Google's button. The server checks the token's signature, issuer, audience and expiry, and stores Google's permanent account id, because an email address can change. An invited address is linked to the first Google account that proves it owns it, so only Gmail and Workspace addresses are accepted.
- Three demo users without passwords remain so reviewers can try sharing without an account. Google sign-in can never take over a demo user. Invited addresses are not listed to other users.
- A conflict asks the user to copy and reload. There is no automatic merge.
- Markdown parsing runs inside the request. Crafted input can make it very slow; size and time limits contain it, and a worker thread would fix it.
