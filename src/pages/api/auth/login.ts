// La Suite: core/authentication (theirs is OIDC). Google accounts, or a demo user without a password.
import { parseGoogleClaims, parseLogin } from '@/backend/core/api/serializers'
import { publicApiHandler } from '@/backend/core/api/handler'
import { createSessionToken, sessionCookie, verifyGoogleToken } from '@/backend/core/authentication'
import type { Queryable } from '@/backend/core/db'
import { Conflict, UnsupportedMediaType, ValidationError } from '@/backend/core/errors'
import { listDemoUsers, upsertGoogleUser, type User } from '@/backend/core/models'

async function googleUser(db: Queryable, credential: string): Promise<User> {
  const identity = parseGoogleClaims(await verifyGoogleToken(credential))
  const user = await upsertGoogleUser(db, identity)
  if (!user) throw new Conflict('That email address already belongs to another account.')
  return user
}

async function demoUser(db: Queryable, userId: string): Promise<User> {
  const user = (await listDemoUsers(db)).find((demo) => demo.id === userId)
  if (!user) throw new ValidationError('That demo user does not exist.')
  return user
}

export default publicApiHandler({
  async POST({ req, res, db }) {
    // A form on another site cannot send JSON, so it cannot sign a visitor in to someone else's account.
    if (!req.headers['content-type']?.startsWith('application/json')) {
      throw new UnsupportedMediaType('Send JSON.')
    }
    const login = parseLogin(req.body)
    const user =
      'credential' in login
        ? await googleUser(db, login.credential)
        : await demoUser(db, login.userId)
    res.setHeader('Set-Cookie', sessionCookie(await createSessionToken(user.id)))
    res.status(204).end()
  },
})
