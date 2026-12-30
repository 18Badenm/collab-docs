// Input checks. La Suite: core/api/serializers.py
import { getSchema } from '@tiptap/core'
import { z } from 'zod'
import { ROLES } from '../choices'
import { extensions, isSafeHref } from '../../../frontend/features/docs/doc-editor/extensions'
import { NotFound, PayloadTooLarge, ValidationError } from '../errors'
import type { GoogleIdentity } from '../models'

export const MAX_CONTENT_BYTES = 3 * 1024 * 1024
const MAX_DEPTH = 100
const MAX_TITLE_LENGTH = 200
const MAX_NAME_LENGTH = 200

const uuid = z.guid()
// Stored and compared in lower case.
const email = z.string().trim().toLowerCase().pipe(z.email().max(254))
const login = z.union([
  z.strictObject({ userId: uuid }),
  z.strictObject({ credential: z.string().min(1).max(8192) }),
])

/** A malformed id is reported like an unknown one. */
export function parseDocumentId(value: unknown): string {
  const result = uuid.safeParse(value)
  if (!result.success) throw new NotFound()
  return result.data
}

export function parseLogin(body: unknown): z.infer<typeof login> {
  const result = login.safeParse(body)
  if (!result.success) throw new ValidationError('Choose a demo user or sign in with Google.')
  return result.data
}

/** Postgres cannot store NUL characters or unpaired surrogates. */
function isStorableText(value: string): boolean {
  return value.isWellFormed() && !value.includes('\0')
}

const googleClaims = z.object({
  sub: z.string().min(1).max(255),
  email,
  email_verified: z.literal(true),
  hd: z.string().min(1).optional(),
  name: z.string().optional(),
})

/** Who a verified Google token belongs to. */
export function parseGoogleClaims(claims: unknown): GoogleIdentity {
  const result = googleClaims.safeParse(claims)
  if (!result.success) throw new ValidationError('Your Google account has no verified email address.')
  const { sub, email, hd, name } = result.data
  // For any other address, Google cannot promise that the account still owns it.
  if (!hd && !email.endsWith('@gmail.com')) {
    throw new ValidationError('Use a Gmail or Google Workspace account to sign in.')
  }
  const displayName = name?.trim().slice(0, MAX_NAME_LENGTH).toWellFormed()
  return {
    sub,
    email,
    name: displayName && isStorableText(displayName) ? displayName : email.split('@')[0],
  }
}

export function parseTitle(value: unknown): string {
  const title = typeof value === 'string' ? value.trim() : ''
  if (!title) throw new ValidationError('The title cannot be blank.')
  if (title.length > MAX_TITLE_LENGTH) {
    throw new ValidationError(`The title cannot be longer than ${MAX_TITLE_LENGTH} characters.`)
  }
  if (!isStorableText(title)) throw new ValidationError('The title has unsupported characters.')
  return title
}

const update = z.union([
  z.strictObject({ title: z.string() }),
  z.strictObject({ content: z.unknown(), version: z.int().positive() }),
])

export function parseUpdate(body: unknown): z.infer<typeof update> {
  const result = update.safeParse(body)
  if (!result.success) throw new ValidationError('Send either a title, or content and a version.')
  return result.data
}

const schema = getSchema(extensions)

type Check = (value: unknown) => boolean
const oneOf =
  (...allowed: unknown[]): Check =>
  (value) =>
    allowed.includes(value)
const optionalText: Check = (value) =>
  value === null || (typeof value === 'string' && isStorableText(value))

/** Every attribute allowed on a node or mark. Anything not listed is rejected. */
const ATTRIBUTES: Record<string, Record<string, Check>> = {
  heading: { level: oneOf(1, 2, 3, 4, 5, 6) },
  orderedList: {
    start: (value) => Number.isInteger(value) && (value as number) >= 0,
    type: oneOf(null, '1', 'a', 'A', 'i', 'I'),
  },
  codeBlock: { language: optionalText },
  link: {
    href: (value) => isSafeHref(value) && isStorableText(value as string),
    target: oneOf(null, '_blank'),
    rel: oneOf(null, 'noopener noreferrer nofollow'),
    class: oneOf(null),
    title: optionalText,
  },
}

const invalid = () => new ValidationError('The document has content that is not supported.')

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

/** A node or mark: a known type, known keys and known attribute values. */
function checkEntry(
  entry: unknown,
  types: object,
  keys: string[],
): asserts entry is Record<string, unknown> {
  if (!isObject(entry) || typeof entry.type !== 'string') throw invalid()
  if (!Object.hasOwn(types, entry.type)) throw invalid()
  if (Object.keys(entry).some((key) => !keys.includes(key))) throw invalid()
  if (entry.attrs === undefined) return
  if (!isObject(entry.attrs)) throw invalid()
  const allowed = ATTRIBUTES[entry.type] ?? {}
  for (const [name, value] of Object.entries(entry.attrs)) {
    if (!Object.hasOwn(allowed, name) || !allowed[name](value)) throw invalid()
  }
}

function asList(value: unknown): unknown[] {
  if (value === undefined) return []
  if (!Array.isArray(value)) throw invalid()
  return value
}

/** The editor JSON allowlist. Tiptap's own check misses unknown attributes and unsafe links. */
export function parseContent(content: unknown): Record<string, unknown> {
  // Walked with a stack, because deep nesting would overflow a recursive check.
  const stack: [unknown, number][] = [[content, 1]]
  while (stack.length) {
    const [node, depth] = stack.pop()!
    if (depth > MAX_DEPTH) throw new ValidationError('The document is nested too deeply.')
    checkEntry(node, schema.nodes, ['type', 'attrs', 'content', 'text', 'marks'])
    if (node.text !== undefined) {
      if (typeof node.text !== 'string' || !isStorableText(node.text)) throw invalid()
    }
    for (const mark of asList(node.marks)) checkEntry(mark, schema.marks, ['type', 'attrs'])
    for (const child of asList(node.content)) stack.push([child, depth + 1])
  }

  if (Buffer.byteLength(JSON.stringify(content)) > MAX_CONTENT_BYTES) {
    throw new PayloadTooLarge('The document is too large to save (limit 3 MB).')
  }
  const document = content as Record<string, unknown>
  if (document.type !== 'doc') throw invalid()
  try {
    schema.nodeFromJSON(document).check()
  } catch (error) {
    if (error instanceof RangeError) throw invalid()
    throw error
  }
  return document
}

export function parseAccessId(value: unknown): string {
  return parseDocumentId(value)
}

const linkConfiguration = z.strictObject({
  linkReach: z.enum(['restricted', 'authenticated']),
  linkRole: z.enum(['reader', 'editor']),
})
const newAccess = z.strictObject({ email, role: z.enum(ROLES) })
const accessChange = z.strictObject({ role: z.enum(ROLES) })

function parse<T>(validator: z.ZodType<T>, body: unknown, message: string): T {
  const result = validator.safeParse(body)
  if (!result.success) throw new ValidationError(message)
  return result.data
}

export const parseLinkConfiguration = (body: unknown) =>
  parse(linkConfiguration, body, 'Choose who can open the link and what they can do.')
export const parseNewAccess = (body: unknown) =>
  parse(newAccess, body, 'Enter a valid email address and choose a role.')
export const parseAccessChange = (body: unknown) => parse(accessChange, body, 'Choose a role.')
