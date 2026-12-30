import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  createSessionToken,
  getCurrentUser,
  safeNextPath,
} from '@/backend/core/authentication'
import type { Db } from '@/backend/core/db'
import { getUserByEmail, insertUser } from '@/backend/core/models'
import login from '@/pages/api/auth/login'
import { ALICE, callApi, testDb } from './utils'

describe('authentication', () => {
  let db: Db
  beforeEach(async () => {
    db = await testDb()
  })
  afterEach(async () => {
    vi.unstubAllEnvs()
    await db.close()
  })

  it('accepts a cookie it signed', async () => {
    const response = await callApi(db, login, { method: 'POST', body: { userId: ALICE } })
    const [, session] = /^session=([^;]+); .*HttpOnly/.exec(
      String(response.headers['Set-Cookie']),
    )!

    expect(await getCurrentUser(db, { session })).toMatchObject({ name: 'Alice' })
  })

  it('refuses to sign in an unknown user', async () => {
    const userId = '00000000-0000-4000-8000-000000000099'
    const response = await callApi(db, login, { method: 'POST', body: { userId } })

    expect(response.status).toBe(400)
    expect(response.headers['Set-Cookie']).toBeUndefined()
  })

  it('no longer signs anyone in by email address or by an invited user id', async () => {
    await insertUser(db, 'guest', 'guest@gmail.com')
    const guest = (await getUserByEmail(db, 'guest@gmail.com'))!

    for (const body of [{ email: 'guest@gmail.com' }, { userId: guest.id }]) {
      const response = await callApi(db, login, { method: 'POST', body })
      expect(response.status).toBe(400)
      expect(response.headers['Set-Cookie']).toBeUndefined()
    }
  })

  it('refuses a sign-in that is not JSON, as a form on another site would send', async () => {
    const response = await callApi(db, login, {
      method: 'POST',
      headers: { 'content-type': 'application/x-www-form-urlencoded' },
      body: { userId: ALICE },
    })

    expect(response.status).toBe(415)
    expect(response.headers['Set-Cookie']).toBeUndefined()
  })

  it('rejects a tampered cookie', async () => {
    const [header, , signature] = (await createSessionToken(ALICE)).split('.')
    const forged = Buffer.from(JSON.stringify({ sub: ALICE, exp: 9999999999 })).toString('base64url')

    expect(await getCurrentUser(db, { session: `${header}.${forged}.${signature}` })).toBeNull()
  })

  it('rejects an expired cookie', async () => {
    const session = await createSessionToken(ALICE, Math.floor(Date.now() / 1000) - 60)

    expect(await getCurrentUser(db, { session })).toBeNull()
  })

  it('refuses to run without SESSION_SECRET', async () => {
    vi.stubEnv('SESSION_SECRET', '')

    await expect(getCurrentUser(db, { session: 'x' })).rejects.toThrow('SESSION_SECRET')
  })

  it('redirects only to paths inside the app', () => {
    expect(safeNextPath('/docs/abc?x=1')).toBe('/docs/abc?x=1')
    for (const unsafe of ['https://evil.test', '//evil.test', '/\\evil.test', '/.//evil.test', 'docs', undefined]) {
      expect(safeNextPath(unsafe)).toBe('/')
    }
  })
})
