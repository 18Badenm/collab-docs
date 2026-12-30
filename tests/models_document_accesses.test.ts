import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { effectiveRole } from '@/backend/core/api/permissions'
import { createDocument, deleteAccess, updateAccess } from '@/backend/core/api/viewsets'
import type { Db } from '@/backend/core/db'
import { Conflict } from '@/backend/core/errors'
import { insertAccess, type User } from '@/backend/core/models'
import { ALICE, BOB, rows, testDb, userOf } from './utils'

describe('models document accesses', () => {
  let db: Db
  let alice: User
  let id: string
  let ownerAccess: string
  beforeEach(async () => {
    db = await testDb()
    alice = await userOf(db, ALICE)
    id = (await createDocument(db, alice)).id
    ownerAccess = (await rows(db, 'document_accesses'))[0].id as string
  })
  afterEach(() => db.close())

  it('the database allows one role per user per document', async () => {
    const insert = db.query(
      "INSERT INTO document_accesses (document_id, user_id, role) VALUES ($1, $2, 'reader')",
      [id, ALICE],
    )

    await expect(insert).rejects.toThrow('unique')
  })

  it('the last owner cannot be removed or demoted', async () => {
    const before = await rows(db, 'document_accesses')

    await expect(deleteAccess(db, alice, id, ownerAccess)).rejects.toThrow(Conflict)
    await expect(updateAccess(db, alice, id, ownerAccess, { role: 'editor' })).rejects.toThrow(
      Conflict,
    )
    expect(await rows(db, 'document_accesses')).toEqual(before)
  })

  it('one of two owners can be removed', async () => {
    await insertAccess(db, id, BOB, 'owner')

    await deleteAccess(db, alice, id, ownerAccess)

    expect(await rows(db, 'document_accesses')).toMatchObject([{ user_id: BOB, role: 'owner' }])
  })

  it('effective role is the highest of the named role and the link role', () => {
    const open = { linkReach: 'authenticated', linkRole: 'editor' } as const

    expect(effectiveRole('reader', open)).toBe('editor')
    expect(effectiveRole('owner', open)).toBe('owner')
    expect(effectiveRole(null, open)).toBe('editor')
  })

  it('a restricted link gives no role', () => {
    expect(effectiveRole(null, { linkReach: 'restricted', linkRole: 'editor' })).toBeNull()
  })
})
