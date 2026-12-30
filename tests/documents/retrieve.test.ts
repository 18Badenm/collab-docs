import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { createDocument, retrieveDocument } from '@/backend/core/api/viewsets'
import type { Db } from '@/backend/core/db'
import { NotFound } from '@/backend/core/errors'
import { insertAccess, type User } from '@/backend/core/models'
import { ALICE, BOB, CAROL, rows, testDb, userOf } from '../utils'

describe('documents retrieve', () => {
  let db: Db
  let alice: User
  let bob: User
  let carol: User
  let id: string
  beforeEach(async () => {
    db = await testDb()
    ;[alice, bob, carol] = await Promise.all([ALICE, BOB, CAROL].map((user) => userOf(db, user)))
    id = (await createDocument(db, alice)).id
  })
  afterEach(() => db.close())

  const tracesOf = async (user: User) =>
    (await rows(db, 'link_traces')).filter((trace) => trace.user_id === user.id)

  it('owner and named reader get the document with their role', async () => {
    await insertAccess(db, id, bob.id, 'reader')

    expect(await retrieveDocument(db, alice, id)).toMatchObject({ role: 'owner', version: 1 })
    expect(await retrieveDocument(db, bob, id)).toMatchObject({
      role: 'reader',
      ownerName: 'Alice',
      abilities: { retrieve: true, update: false, manageSharing: false },
    })
  })

  it('unrelated user on a restricted document: 404 and no trace row', async () => {
    await expect(retrieveDocument(db, carol, id)).rejects.toThrow(NotFound)
    expect(await tracesOf(carol)).toEqual([])
  })

  it('link visitor: exactly one trace row after two visits', async () => {
    await db.query("UPDATE documents SET link_reach = 'authenticated' WHERE id = $1", [id])

    await retrieveDocument(db, carol, id)
    await retrieveDocument(db, carol, id)

    expect(await tracesOf(carol)).toHaveLength(1)
  })

  it('malformed or unknown document id: 404', async () => {
    await expect(retrieveDocument(db, alice, 'not-a-uuid')).rejects.toThrow(NotFound)
    await expect(retrieveDocument(db, alice, CAROL)).rejects.toThrow(NotFound)
  })
})
