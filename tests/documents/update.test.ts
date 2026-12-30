import { getSchema } from '@tiptap/core'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { createDocument } from '@/backend/core/api/viewsets'
import { createSessionToken } from '@/backend/core/authentication'
import type { Db } from '@/backend/core/db'
import { insertAccess } from '@/backend/core/models'
import { extensions } from '@/frontend/features/docs/doc-editor/extensions'
import document from '@/pages/api/documents/[id]/index'
import { ALICE, BOB, CAROL, callApi, rows, testDb, userOf } from '../utils'

const doc = (...content: unknown[]) => ({ type: 'doc', content })
const text = (value: string, ...marks: unknown[]) => ({ type: 'text', text: value, marks })
const paragraph = (...content: unknown[]) => ({ type: 'paragraph', content })
const item = (value: string) => ({ type: 'listItem', content: [paragraph(text(value))] })
const link = (href: string) => ({ type: 'link', attrs: { href } })

// Passed through the editor schema, so it looks exactly like what the browser sends.
const FORMATTED = getSchema(extensions)
  .nodeFromJSON(
    doc(
      { type: 'heading', attrs: { level: 2 }, content: [text('Title')] },
      paragraph(
        text('bold', { type: 'bold' }),
        text('italic', { type: 'italic' }),
        text('under', { type: 'underline' }),
        text('site', link('https://example.com')),
      ),
      { type: 'bulletList', content: [item('a')] },
      { type: 'orderedList', content: [item('b')] },
      { type: 'pageBreak' },
      { type: 'paragraph' },
    ),
  )
  .toJSON()

describe('documents update', () => {
  let db: Db
  let id: string
  beforeEach(async () => {
    db = await testDb()
    id = (await createDocument(db, await userOf(db, ALICE))).id
  })
  afterEach(() => db.close())

  const patch = async (userId: string, body: unknown) =>
    callApi(db, document, {
      method: 'PATCH',
      query: { id },
      cookies: { session: await createSessionToken(userId) },
      body,
    })
  const row = async () => (await rows(db, 'documents'))[0]

  async function expectRejected(userId: string, body: unknown, status: number) {
    const before = await row()
    expect((await patch(userId, body)).status).toBe(status)
    expect(await row()).toEqual(before)
  }

  it('formatting and page break come back identical and the version rises by one', async () => {
    const response = await patch(ALICE, { content: FORMATTED, version: 1 })

    expect(response).toMatchObject({ status: 200, body: { version: 2 } })
    expect(await row()).toMatchObject({ content: FORMATTED, version: 2 })
  })

  it('stale version: 409 and the row is unchanged', async () => {
    await patch(ALICE, { content: FORMATTED, version: 1 })

    await expectRejected(ALICE, { content: doc(paragraph(text('late'))), version: 1 }, 409)
  })

  it('reader: 403 and the row is unchanged', async () => {
    await insertAccess(db, id, BOB, 'reader')

    await expectRejected(BOB, { content: FORMATTED, version: 1 }, 403)
    await expectRejected(BOB, { title: 'Mine' }, 403)
  })

  it('unrelated user: 404 and the row is unchanged', async () => {
    await expectRejected(CAROL, { content: FORMATTED, version: 1 }, 404)
  })

  it('link editor can save', async () => {
    await db.query("UPDATE documents SET link_reach = 'authenticated', link_role = 'editor'")

    expect((await patch(CAROL, { content: FORMATTED, version: 1 })).status).toBe(200)
    expect(await row()).toMatchObject({ version: 2 })
  })

  it.each([
    ['unknown node', doc({ type: 'iframe' })],
    ['unknown mark', doc(paragraph(text('x', { type: 'blink' })))],
    ['unknown attribute', doc({ type: 'paragraph', attrs: { onclick: 'x' } })],
    ['unknown key', doc({ type: 'paragraph', html: '<b>' })],
    ['heading level out of range', doc({ type: 'heading', attrs: { level: 99 } })],
    ['javascript: link', doc(paragraph(text('x', link('javascript:alert(1)'))))],
    ['wrong structure', doc({ type: 'listItem' })],
    ['NUL character', doc(paragraph(text('a\0')))],
    ['broken Unicode', doc(paragraph(text('\ud800')))],
    ['not a document', paragraph(text('x'))],
  ])('%s: 400 and the row is unchanged', async (_name, content) => {
    await expectRejected(ALICE, { content, version: 1 }, 400)
  })

  it('nesting too deep: 400 and the row is unchanged', async () => {
    let node: unknown = { type: 'paragraph' }
    for (let level = 0; level < 20000; level++) node = { type: 'blockquote', content: [node] }

    await expectRejected(ALICE, { content: doc(node), version: 1 }, 400)
  })

  it('content over 3 MB: 413 and the row is unchanged', async () => {
    const content = doc(paragraph(text('a'.repeat(3 * 1024 * 1024))))

    await expectRejected(ALICE, { content, version: 1 }, 413)
  })

  it('rename changes only the title, not the version', async () => {
    const before = await row()

    expect((await patch(ALICE, { title: '  Plan  ' })).status).toBe(200)

    expect(await row()).toEqual({ ...before, title: 'Plan', updated_at: expect.any(Date) })
  })

  it('blank or too long title: 400 and the row is unchanged', async () => {
    await expectRejected(ALICE, { title: '   ' }, 400)
    await expectRejected(ALICE, { title: 'a'.repeat(201) }, 400)
  })
})
