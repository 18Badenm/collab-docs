// Playwright, three separate signed-in browsers:
// 1. Alice creates a document, formats text, adds a page break, renames it, and refreshes: all still there.
// 2. Alice shares it with Bob as a reader. Bob sees it under "Shared with me" and cannot edit.
// 3. Carol opens the link and gets the 404 page.
// 4. Alice opens the link to signed-in users. Carol opens it and it appears under "Shared with me".
// 5. Alice makes Bob an editor, then removes him while he types: his text stays on screen with a message.
// La Suite: e2e/__tests__/app-impress/doc-visibility.spec.ts, doc-member-create.spec.ts
