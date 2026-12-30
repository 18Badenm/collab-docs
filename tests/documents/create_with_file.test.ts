import { Readable } from 'node:stream'
import type { NextApiRequest, NextApiResponse } from 'next'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { createDocumentFromFile } from '@/backend/core/api/viewsets'
import { createSessionToken } from '@/backend/core/authentication'
import type { Db } from '@/backend/core/db'
import type { User } from '@/backend/core/models'
import documents from '@/pages/api/documents/index'
import { ALICE, rows, testDb, userOf } from '../utils'

describe('documents create with file', () => {
  let db: Db
  let alice: User
  beforeEach(async () => {
    db = await testDb()
    alice = await userOf(db, ALICE)
  })
  afterEach(() => db.close())

  const stored = async () => (await rows(db, 'documents'))[0]

  /** Sends a real multipart body to the route. */
  async function upload(name: string, data: string | Uint8Array<ArrayBuffer>) {
    ;(globalThis as { __db?: Promise<Db> }).__db = Promise.resolve(db)
    const form = new FormData()
    form.append('file', new File([data], name))
    const encoded = new Response(form)
    const req = Object.assign(Readable.from([Buffer.from(await encoded.arrayBuffer())]), {
      method: 'POST',
      headers: { 'content-type': encoded.headers.get('content-type')! },
      cookies: { session: await createSessionToken(ALICE) },
    })
    const result = { status: 200, body: undefined as unknown }
    const res = {
      setHeader: () => res,
      status: (status: number) => ((result.status = status), res),
      json: (body: unknown) => ((result.body = body), res),
    }
    await documents(req as unknown as NextApiRequest, res as unknown as NextApiResponse)
    return result
  }

  it('.md keeps headings, bold and lists, and creates the owner access', async () => {
    const response = await upload('nöte.md', '# Title\n\n**bold**\n\n- a\n\n1. b\n')

    expect(response.status).toBe(201)
    expect(await stored()).toMatchObject({
      title: 'nöte',
      content: {
        content: [
          { type: 'heading', attrs: { level: 1 } },
          { type: 'paragraph', content: [{ text: 'bold', marks: [{ type: 'bold' }] }] },
          { type: 'bulletList' },
          { type: 'orderedList' },
        ],
      },
    })
    expect(await rows(db, 'document_accesses')).toMatchObject([{ user_id: ALICE, role: 'owner' }])
  })

  it('.txt keeps paragraphs and blank lines, without reading Markdown', async () => {
    await upload('plain.TXT', 'one\r\n\r\n# not a heading\r\n')

    expect((await stored()).content).toEqual({
      type: 'doc',
      content: [
        { type: 'paragraph', content: [{ type: 'text', text: 'one' }] },
        { type: 'paragraph' },
        { type: 'paragraph', content: [{ type: 'text', text: '# not a heading' }] },
      ],
    })
  })

  it.each([
    ['wrong file type', 'a.pdf', 'x', 415],
    ['over 1 MB', 'a.txt', 'a'.repeat(1024 * 1024 + 1), 413],
    ['far over 1 MB', 'a.txt', 'a'.repeat(3 * 1024 * 1024), 413],
    ['invalid UTF-8', 'a.txt', new Uint8Array([0xff, 0xfe, 0x41]), 422],
    ['NUL character', 'a.txt', 'a\0b', 422],
    ['empty file', 'a.md', '', 400],
    ['only a comment or blank lines', 'a.md', '\n\n  \n', 400],
    ['unsupported content', 'a.md', '![x](https://a.test/x.png)', 422],
  ])('%s: rejected and no rows', async (_name, fileName, data, status) => {
    const response = await upload(fileName, data)

    expect(response.status).toBe(status)
    expect(await rows(db, 'documents')).toEqual([])
    expect(await rows(db, 'document_accesses')).toEqual([])
  })

  it('converted content over 3 MB: rejected and no rows', async () => {
    const file = Buffer.from('- a\n'.repeat(60_000))

    await expect(async () => createDocumentFromFile(db, alice, 'a.md', file)).rejects.toThrow('3 MB')
    expect(await rows(db, 'documents')).toEqual([])
  })
})
