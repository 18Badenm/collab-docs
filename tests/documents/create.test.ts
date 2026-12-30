import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { createSessionToken } from '@/backend/core/authentication'
import type { Db } from '@/backend/core/db'
import documents from '@/pages/api/documents/index'
import { ALICE, callApi, rows, testDb } from '../utils'

describe('documents create', () => {
  let db: Db
  beforeEach(async () => {
    db = await testDb()
  })
  afterEach(() => db.close())

  it('creates the document and one owner access row', async () => {
    const cookies = { session: await createSessionToken(ALICE) }
    const response = await callApi(db, documents, { method: 'POST', cookies })

    expect(response.status).toBe(201)
    const { id } = response.body as { id: string }
    expect(await rows(db, 'documents')).toMatchObject([
      { id, title: 'Untitled document', version: 1, link_reach: 'restricted' },
    ])
    expect(await rows(db, 'document_accesses')).toMatchObject([
      { document_id: id, user_id: ALICE, role: 'owner' },
    ])
  })

  it('signed out: 401 and no rows', async () => {
    const response = await callApi(db, documents, { method: 'POST' })

    expect(response.status).toBe(401)
    expect(await rows(db, 'documents')).toEqual([])
    expect(await rows(db, 'document_accesses')).toEqual([])
  })
})
