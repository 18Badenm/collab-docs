import type { NextApiRequest, NextApiResponse } from 'next'
import { createDb, type Db } from '@/backend/core/db'
import { getUser, type User } from '@/backend/core/models'
import { migrate } from '../scripts/migrate'

process.env.SESSION_SECRET = 'test-secret-that-is-at-least-32-characters'

export const ALICE = '00000000-0000-4000-8000-000000000001'
export const BOB = '00000000-0000-4000-8000-000000000002'
export const CAROL = '00000000-0000-4000-8000-000000000003'

export async function testDb(): Promise<Db> {
  const db = await createDb({ PGLITE_DIR: 'memory://' })
  await migrate(db)
  return db
}

export async function userOf(db: Db, id: string): Promise<User> {
  const user = await getUser(db, id)
  if (!user) throw new Error(`Seed user ${id} is missing`)
  return user
}

export async function rows(db: Db, table: string): Promise<Record<string, unknown>[]> {
  return (await db.query<Record<string, unknown>>(`SELECT * FROM ${table}`)).rows
}

/** Calls a real API route against the given database. */
export async function callApi(
  db: Db,
  handler: (req: NextApiRequest, res: NextApiResponse) => Promise<void>,
  request: { method: string; query?: Record<string, string>; cookies?: Record<string, string>; headers?: Record<string, string>; body?: unknown },
) {
  ;(globalThis as { __db?: Promise<Db> }).__db = Promise.resolve(db)
  const result = { status: 200, body: undefined as unknown, headers: {} as Record<string, unknown> }
  const res = {
    setHeader: (name: string, value: unknown) => ((result.headers[name] = value), res),
    status: (status: number) => ((result.status = status), res),
    json: (body: unknown) => ((result.body = body), res),
    end: () => res,
  }
  await handler(
    { cookies: {}, query: {}, headers: { 'content-type': 'application/json' }, ...request } as unknown as NextApiRequest,
    res as unknown as NextApiResponse,
  )
  return result
}
