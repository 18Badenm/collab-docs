import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { createDb, type Db } from '@/backend/core/db'
import { insertDocument } from '@/backend/core/models'
import { migrate } from '../scripts/migrate'
import { rows, testDb } from './utils'

describe('db', () => {
  let db: Db
  beforeEach(async () => {
    db = await testDb()
  })
  afterEach(() => db.close())

  it('production without DATABASE_URL throws', async () => {
    await expect(createDb({ NODE_ENV: 'production' })).rejects.toThrow('DATABASE_URL')
  })

  it('a failed transaction leaves no rows', async () => {
    const failing = db.transaction(async (tx) => {
      await insertDocument(tx, 'Lost', {})
      throw new Error('boom')
    })

    await expect(failing).rejects.toThrow('boom')
    expect(await rows(db, 'documents')).toEqual([])
  })

  it('migrations and seed can run twice', async () => {
    await migrate(db)

    expect(await rows(db, 'users')).toHaveLength(3)
    expect(await rows(db, 'schema_migrations')).toHaveLength(3)
  })
})
