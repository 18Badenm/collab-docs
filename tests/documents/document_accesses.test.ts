import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import {
  createAccess,
  createDocument,
  deleteAccess,
  listAccesses,
  retrieveDocument,
  updateAccess,
} from '@/backend/core/api/viewsets'
import type { Db } from '@/backend/core/db'
import { Conflict, NotFound, PermissionDenied, ValidationError } from '@/backend/core/errors'
import { getUserByEmail, listDemoUsers, type User } from '@/backend/core/models'
import { ALICE, BOB, CAROL, rows, testDb, userOf } from '../utils'

describe('document accesses', () => {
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

  const members = async () =>
    (await rows(db, 'document_accesses'))
      .map((row) => `${row.user_id === ALICE ? 'alice' : row.user_id === BOB ? 'bob' : 'carol'}:${row.role}`)
      .sort()
  const addBob = async (role = 'reader') =>
    (await createAccess(db, alice, id, { email: 'bob@example.com', role })).find((a) => a.userId === BOB)!.id

  it('owner adds a member', async () => {
    await addBob('editor')

    expect(await members()).toEqual(['alice:owner', 'bob:editor'])
  })

  it('owner lists members by name; others cannot', async () => {
    await addBob()

    expect(await listAccesses(db, alice, id)).toMatchObject([
      { userName: 'Alice', role: 'owner' },
      { userName: 'Bob', role: 'reader' },
    ])
    await expect(listAccesses(db, bob, id)).rejects.toThrow(PermissionDenied)
  })

  it('owner changes a member role', async () => {
    const access = await addBob()

    await updateAccess(db, alice, id, access, { role: 'editor' })

    expect(await members()).toEqual(['alice:owner', 'bob:editor'])
  })

  it('owner removes a member, who then gets 404', async () => {
    const access = await addBob()

    await deleteAccess(db, alice, id, access)

    expect(await members()).toEqual(['alice:owner'])
    await expect(retrieveDocument(db, bob, id)).rejects.toThrow(NotFound)
  })

  it('non-owner: 403 and no row changes', async () => {
    const access = await addBob('editor')

    await expect(createAccess(db, bob, id, { email: 'carol@example.com', role: 'reader' })).rejects.toThrow(
      PermissionDenied,
    )
    await expect(updateAccess(db, bob, id, access, { role: 'owner' })).rejects.toThrow(
      PermissionDenied,
    )
    await expect(deleteAccess(db, bob, id, access)).rejects.toThrow(PermissionDenied)
    expect(await members()).toEqual(['alice:owner', 'bob:editor'])
  })

  it('duplicate member: 409 and still one row', async () => {
    await addBob()

    await expect(createAccess(db, alice, id, { email: 'bob@example.com', role: 'editor' })).rejects.toThrow(
      Conflict,
    )
    expect(await members()).toEqual(['alice:owner', 'bob:reader'])
  })

  it.each([
    { email: 'not-an-email', role: 'reader' },
    { email: 'bob@example.com', role: 'admin' },
    { userId: BOB, role: 'reader' },
  ])('invalid request %j: rejected and no rows', async (body) => {
    await expect(async () => createAccess(db, alice, id, body)).rejects.toThrow(ValidationError)
    expect(await members()).toEqual(['alice:owner'])
    expect(await rows(db, 'users')).toHaveLength(3)
  })

  it('a new email gets an account and access, and is not listed as a demo user', async () => {
    await createAccess(db, alice, id, { email: ' New.Person@Test.dev ', role: 'editor' })

    const invited = (await getUserByEmail(db, 'new.person@test.dev'))!
    expect(invited.name).toBe('new.person')
    expect(await listAccesses(db, alice, id)).toContainEqual(
      expect.objectContaining({ userId: invited.id, role: 'editor' }),
    )
    expect((await listDemoUsers(db)).map((user) => user.name)).toEqual(['Alice', 'Bob', 'Carol'])
    expect((await retrieveDocument(db, invited, id)).role).toBe('editor')
  })

  it('a non-owner cannot create accounts', async () => {
    await createAccess(db, alice, id, { email: 'bob@example.com', role: 'editor' })

    await expect(async () =>
      createAccess(db, bob, id, { email: 'x@test.dev', role: 'reader' }),
    ).rejects.toThrow(PermissionDenied)
    expect(await rows(db, 'users')).toHaveLength(3)
  })

  it('an access id from another document: 404 and no row changes', async () => {
    const access = await addBob()
    const other = (await createDocument(db, alice)).id
    const before = await rows(db, 'document_accesses')

    await expect(deleteAccess(db, alice, other, access)).rejects.toThrow(NotFound)
    expect(await rows(db, 'document_accesses')).toEqual(before)
  })
})
