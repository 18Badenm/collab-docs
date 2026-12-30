import { exportJWK, generateKeyPair, SignJWT, type CryptoKey } from 'jose'
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { createAccess, createDocument, listDocuments } from '@/backend/core/api/viewsets'
import { getCurrentUser } from '@/backend/core/authentication'
import type { Db } from '@/backend/core/db'
import login from '@/pages/api/auth/login'
import { ALICE, callApi, rows, testDb, userOf } from './utils'

const CLIENT_ID = 'test-client.apps.googleusercontent.com'
const SAM = { sub: '1001', email: 'sam@gmail.com', email_verified: true, name: 'Sam Lee' }

describe('sign in with Google', () => {
  let db: Db
  let googleKey: CryptoKey
  let otherKey: CryptoKey
  let jwks: object

  beforeAll(async () => {
    const google = await generateKeyPair('RS256')
    googleKey = google.privateKey
    otherKey = (await generateKeyPair('RS256')).privateKey
    jwks = { keys: [{ ...(await exportJWK(google.publicKey)), kid: 'k1', alg: 'RS256' }] }
  })
  beforeEach(async () => {
    vi.stubEnv('GOOGLE_CLIENT_ID', CLIENT_ID)
    vi.stubGlobal('fetch', async () => Response.json(jwks))
    db = await testDb()
  })
  afterEach(async () => {
    vi.unstubAllEnvs()
    vi.unstubAllGlobals()
    await db.close()
  })

  type Options = { key?: CryptoKey; audience?: string; issuer?: string; expires?: string }

  async function signIn(claims: Record<string, unknown>, options: Options = {}) {
    const credential = await new SignJWT(claims)
      .setProtectedHeader({ alg: 'RS256', kid: 'k1' })
      .setIssuer(options.issuer ?? 'https://accounts.google.com')
      .setAudience(options.audience ?? CLIENT_ID)
      .setExpirationTime(options.expires ?? '1h')
      .sign(options.key ?? googleKey)
    return callApi(db, login, { method: 'POST', body: { credential } })
  }

  const accounts = async () => (await rows(db, 'users')).filter((user) => !user.is_demo)

  it('stores a new account and signs it in', async () => {
    const response = await signIn({ ...SAM, email: 'Sam@Gmail.com' })

    expect(response.status).toBe(204)
    const [account, ...rest] = await accounts()
    expect(rest).toEqual([])
    expect(account).toMatchObject({ name: 'Sam Lee', email: 'sam@gmail.com', google_sub: '1001' })
    const session = /^session=([^;]+)/.exec(String(response.headers['Set-Cookie']))![1]
    expect(await getCurrentUser(db, { session })).toMatchObject({ id: account.id })
  })

  it('finds a returning account by Google id, even after its email changed', async () => {
    await signIn(SAM)
    const [before] = await accounts()
    expect((await signIn({ ...SAM, email: 'new@gmail.com', name: 'Sam Park' })).status).toBe(204)

    expect(await accounts()).toEqual([{ ...before, name: 'Sam Park' }])
  })

  it('gives an invited person the documents shared with them', async () => {
    const alice = await userOf(db, ALICE)
    const { id } = await createDocument(db, alice)
    await createAccess(db, alice, id, { email: 'sam@gmail.com', role: 'editor' })
    const [invited] = await accounts()

    expect((await signIn(SAM)).status).toBe(204)

    expect(await accounts()).toEqual([{ ...invited, name: 'Sam Lee', google_sub: '1001' }])
    const { shared } = await listDocuments(db, await userOf(db, String(invited.id)))
    expect(shared).toMatchObject([{ id, role: 'editor' }])
  })

  it('refuses forged, expired, wrong-app and wrong-issuer tokens', async () => {
    for (const options of [
      { key: otherKey },
      { expires: '-1m' },
      { audience: 'another-app' },
      { issuer: 'https://evil.test' },
    ]) {
      const response = await signIn(SAM, options)
      expect(response.status).toBe(401)
      expect(response.headers['Set-Cookie']).toBeUndefined()
    }
    const garbage = await callApi(db, login, { method: 'POST', body: { credential: 'x.y.z' } })
    expect(garbage.status).toBe(401)
    expect(garbage.body).toMatchObject({ message: expect.stringContaining('could not be verified') })
    expect(await accounts()).toEqual([])
  })

  it('accepts Workspace addresses but not unverified or third-party ones', async () => {
    const work = { ...SAM, email: 'sam@company.test' }
    expect((await signIn(work)).status).toBe(400)
    expect((await signIn({ ...SAM, email_verified: false })).status).toBe(400)
    expect(await accounts()).toEqual([])

    expect((await signIn({ ...work, hd: 'company.test' })).status).toBe(204)
    expect(await accounts()).toMatchObject([{ email: 'sam@company.test' }])
  })

  it('never takes over a demo user or another Google account', async () => {
    await signIn(SAM)
    const before = await rows(db, 'users')

    expect((await signIn({ ...SAM, sub: '2002' })).status).toBe(409)
    const alice = { ...SAM, sub: '3003', email: 'alice@example.com', hd: 'example.com' }
    expect((await signIn(alice)).status).toBe(409)
    expect(await rows(db, 'users')).toEqual(before)
  })

  it('refuses to run without GOOGLE_CLIENT_ID', async () => {
    vi.stubEnv('GOOGLE_CLIENT_ID', '')
    vi.spyOn(console, 'error').mockImplementationOnce(() => {})

    expect((await signIn(SAM)).status).toBe(500)
    expect(await accounts()).toEqual([])
  })
})
