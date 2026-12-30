import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { createDocument, listDocuments, retrieveDocument } from '@/backend/core/api/viewsets'
import type { Db } from '@/backend/core/db'
import { insertAccess, type User } from '@/backend/core/models'
import { ALICE, BOB, CAROL, testDb, userOf } from '../utils'

describe('documents list', () => {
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

  const setReach = (reach: string) =>
    db.query('UPDATE documents SET link_reach = $1 WHERE id = $2', [reach, id])
  const ids = async (user: User) => {
    const { owned, shared } = await listDocuments(db, user)
    return { owned: owned.map((d) => d.id), shared: shared.map((d) => d.id) }
  }

  it('separates owned and shared documents', async () => {
    await insertAccess(db, id, bob.id, 'editor')
    const own = (await createDocument(db, bob)).id

    expect(await ids(bob)).toEqual({ owned: [own], shared: [id] })
    expect(await ids(alice)).toEqual({ owned: [id], shared: [] })
  })

  it('lists a document once when it is both named and traced', async () => {
    await insertAccess(db, id, bob.id, 'reader')
    await setReach('authenticated')
    await retrieveDocument(db, bob, id)

    expect(await ids(bob)).toEqual({ owned: [], shared: [id] })
  })

  it('drops a traced document once its link is restricted', async () => {
    await setReach('authenticated')
    await retrieveDocument(db, carol, id)
    expect(await ids(carol)).toEqual({ owned: [], shared: [id] })

    await setReach('restricted')

    expect(await ids(carol)).toEqual({ owned: [], shared: [] })
  })

  it('does not list documents of unrelated users', async () => {
    await setReach('authenticated')

    expect(await ids(carol)).toEqual({ owned: [], shared: [] })
  })
})
