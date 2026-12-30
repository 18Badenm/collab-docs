import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { createDocument, updateLinkConfiguration } from '@/backend/core/api/viewsets'
import type { Db } from '@/backend/core/db'
import { PermissionDenied, ValidationError } from '@/backend/core/errors'
import { insertAccess, type User } from '@/backend/core/models'
import { ALICE, BOB, rows, testDb, userOf } from '../utils'

describe('documents link configuration', () => {
  let db: Db
  let alice: User
  let bob: User
  let id: string
  beforeEach(async () => {
    db = await testDb()
    ;[alice, bob] = await Promise.all([userOf(db, ALICE), userOf(db, BOB)])
    id = (await createDocument(db, alice)).id
  })
  afterEach(() => db.close())

  const link = async () => {
    const [{ link_reach, link_role }] = await rows(db, 'documents')
    return { link_reach, link_role }
  }
  const unchanged = { link_reach: 'restricted', link_role: 'reader' }

  it('owner changes link reach and role', async () => {
    await updateLinkConfiguration(db, alice, id, { linkReach: 'authenticated', linkRole: 'editor' })

    expect(await link()).toEqual({ link_reach: 'authenticated', link_role: 'editor' })
  })

  it('editor: 403 and the row is unchanged', async () => {
    await insertAccess(db, id, bob.id, 'editor')
    const change = { linkReach: 'authenticated', linkRole: 'editor' }

    await expect(updateLinkConfiguration(db, bob, id, change)).rejects.toThrow(PermissionDenied)
    expect(await link()).toEqual(unchanged)
  })

  it.each([
    { linkReach: 'public', linkRole: 'reader' },
    { linkReach: 'authenticated', linkRole: 'owner' },
    { linkReach: 'authenticated' },
  ])('invalid reach or role %j: rejected and the row is unchanged', async (change) => {
    await expect(updateLinkConfiguration(db, alice, id, change)).rejects.toThrow(ValidationError)
    expect(await link()).toEqual(unchanged)
  })
})
