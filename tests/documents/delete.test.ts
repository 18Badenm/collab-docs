import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { createAccess, createDocument, retrieveDocument } from '@/backend/core/api/viewsets'
import { createSessionToken } from '@/backend/core/authentication'
import type { Db } from '@/backend/core/db'
import type { User } from '@/backend/core/models'
import handler from '@/pages/api/documents/[id]'
import { ALICE, BOB, CAROL, callApi, rows, testDb, userOf } from '../utils'

describe('delete document', () => {
  let db: Db
  let alice: User
  let bob: User
  let id: string
  let other: string

  beforeEach(async () => {
    db = await testDb()
    alice = await userOf(db, ALICE)
    bob = await userOf(db, BOB)
    id = (await createDocument(db, alice)).id
    other = (await createDocument(db, alice)).id
  })

  afterEach(async () => {
    await db.close()
  })

  const remove = async (userId: string) =>
    callApi(db, handler, {
      method: 'DELETE',
      cookies: { session: await createSessionToken(userId) },
      query: { id },
    })

  it('owner deletes the document and its accesses and traces, nothing else', async () => {
    await createAccess(db, alice, id, { email: 'bob@example.com', role: 'editor' })
    await retrieveDocument(db, bob, id)

    expect((await remove(ALICE)).status).toBe(204)

    expect(await rows(db, 'documents')).toEqual([expect.objectContaining({ id: other })])
    expect(await rows(db, 'document_accesses')).toEqual([
      expect.objectContaining({ document_id: other }),
    ])
    expect(await rows(db, 'link_traces')).not.toContainEqual(
      expect.objectContaining({ document_id: id }),
    )
    expect(await rows(db, 'users')).toHaveLength(3)
  })

  it.each(['reader', 'editor'] as const)('%s: 403 and the document stays', async (role) => {
    await createAccess(db, alice, id, { email: 'bob@example.com', role })

    expect((await remove(BOB)).status).toBe(403)
    expect(await rows(db, 'documents')).toHaveLength(2)
  })

  it('someone without access: 404 and the document stays', async () => {
    expect((await remove(CAROL)).status).toBe(404)
    expect(await rows(db, 'documents')).toHaveLength(2)
  })
})
