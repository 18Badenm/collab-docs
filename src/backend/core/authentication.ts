// Session cookies and Google token checks. La Suite: core/authentication/backends.py
import { createRemoteJWKSet, errors, jwtVerify, SignJWT, type JWTPayload } from 'jose'
import type { Queryable } from './db'
import { NotAuthenticated } from './errors'
import { getUser, type User } from './models'

export const SESSION_COOKIE = 'session'
const SESSION_SECONDS = 60 * 60 * 24

function secretKey(): Uint8Array {
  const secret = process.env.SESSION_SECRET
  if (!secret || secret.length < 32) {
    throw new Error('SESSION_SECRET must be set to at least 32 characters')
  }
  return new TextEncoder().encode(secret)
}

export function createSessionToken(
  userId: string,
  expiresAt: number = Math.floor(Date.now() / 1000) + SESSION_SECONDS,
): Promise<string> {
  return new SignJWT()
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(userId)
    .setExpirationTime(expiresAt)
    .sign(secretKey())
}

/** An empty token clears the cookie. */
export function sessionCookie(token: string): string {
  const secure = process.env.NODE_ENV === 'production' ? '; Secure' : ''
  const maxAge = token ? SESSION_SECONDS : 0
  return `${SESSION_COOKIE}=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAge}${secure}`
}

export async function getCurrentUser(
  db: Queryable,
  cookies: Partial<Record<string, string>>,
): Promise<User | null> {
  const token = cookies[SESSION_COOKIE]
  if (!token) return null
  const key = secretKey()
  try {
    const { payload } = await jwtVerify(token, key, { algorithms: ['HS256'] })
    return payload.sub ? await getUser(db, payload.sub) : null
  } catch (error) {
    if (error instanceof errors.JOSEError) return null
    throw error
  }
}

// Fetched on first use, then cached; jose fetches again when Google rotates its keys.
const googleKeys = createRemoteJWKSet(new URL('https://www.googleapis.com/oauth2/v3/certs'))

/** A problem with the token itself. Failing to reach Google is not one, and is reported as a 500. */
const BAD_TOKEN = [
  errors.JWTExpired,
  errors.JWTClaimValidationFailed,
  errors.JWTInvalid,
  errors.JWSInvalid,
  errors.JWSSignatureVerificationFailed,
  errors.JWKSNoMatchingKey,
  errors.JOSEAlgNotAllowed,
]

/** Checks the signature, that the token was issued by Google for this app, and its expiry. */
export async function verifyGoogleToken(credential: string): Promise<JWTPayload> {
  const audience = process.env.GOOGLE_CLIENT_ID
  if (!audience) throw new Error('GOOGLE_CLIENT_ID must be set to sign in with Google')
  try {
    const { payload } = await jwtVerify(credential, googleKeys, {
      algorithms: ['RS256'],
      issuer: ['https://accounts.google.com', 'accounts.google.com'],
      audience,
      requiredClaims: ['exp', 'sub'],
    })
    return payload
  } catch (error) {
    if (BAD_TOKEN.some((type) => error instanceof type)) {
      throw new NotAuthenticated('Google sign-in could not be verified. Please try again.')
    }
    throw error
  }
}

/** Only a path inside this app, otherwise "/". */
export function safeNextPath(value: unknown): string {
  if (typeof value !== 'string' || !value.startsWith('/')) return '/'
  const base = 'http://app.invalid'
  const url = new URL(value, base)
  const path = `${url.pathname}${url.search}`
  return url.origin === base && !path.startsWith('//') ? path : '/'
}
