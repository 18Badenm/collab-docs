// One function per API action. La Suite: core/api/viewsets.py
import type { LinkReach, LinkRole, Role } from '../choices'
import type { Db, Queryable } from '../db'
import { Conflict, NotFound, PermissionDenied } from '../errors'
import {
  deleteAccess as deleteAccessRow,
  getDocument,
  deleteDocumentRow,
  getUserByEmail,
  insertUser,
  insertAccess,
  insertDocument,
  insertLinkTrace,
  listAccessibleDocuments,
  listAccesses as listAccessRows,
  lockDocument,
  updateAccessRole,
  updateLink,
  updateContent,
  updateTitle,
  type Access,
  type DocumentRow,
  type User,
} from '../models'
import { convertFile } from '../services/converter-service'
import { effectiveRole, getAbilities, type Abilities } from './permissions'
import {
  parseAccessChange,
  parseAccessId,
  parseContent,
  parseDocumentId,
  parseLinkConfiguration,
  parseNewAccess,
  parseTitle,
  parseUpdate,
} from './serializers'

export interface DocumentSummary {
  id: string
  title: string
  role: Role
  ownerName: string | null
  updatedAt: string
}

export interface DocumentDetail extends DocumentSummary {
  content: unknown
  version: number
  abilities: Abilities
  viewerId: string
  linkReach: LinkReach
  linkRole: LinkRole
}

const EMPTY_CONTENT = { type: 'doc', content: [{ type: 'paragraph' }] }

function roleFor(row: DocumentRow): Role | null {
  return effectiveRole(row.named_role, { linkReach: row.link_reach, linkRole: row.link_role })
}

function summarize(row: DocumentRow, role: Role): DocumentSummary {
  return {
    id: row.id,
    title: row.title,
    role,
    ownerName: row.owner_name,
    updatedAt: row.updated_at.toISOString(),
  }
}

export async function listDocuments(
  db: Db,
  user: User,
): Promise<{ owned: DocumentSummary[]; shared: DocumentSummary[] }> {
  const documents = (await listAccessibleDocuments(db, user.id)).flatMap((row) => {
    const role = roleFor(row)
    return role ? [summarize(row, role)] : []
  })
  return {
    owned: documents.filter((document) => document.role === 'owner'),
    shared: documents.filter((document) => document.role !== 'owner'),
  }
}

/** Inserts a document and its owner access together, or neither. */
async function insertOwnedDocument(
  db: Db,
  user: User,
  title: string,
  content: unknown,
): Promise<{ id: string }> {
  return db.transaction(async (tx) => {
    const id = await insertDocument(tx, title, content)
    await insertAccess(tx, id, user.id, 'owner')
    return { id }
  })
}

export function createDocument(db: Db, user: User): Promise<{ id: string }> {
  return insertOwnedDocument(db, user, 'Untitled document', EMPTY_CONTENT)
}

export function createDocumentFromFile(
  db: Db,
  user: User,
  fileName: string,
  bytes: Uint8Array,
): Promise<{ id: string }> {
  const { title, content } = convertFile(fileName, bytes)
  return insertOwnedDocument(db, user, title, content)
}

/** The document and the user's role on it. No access looks the same as no document. */
async function getAccessibleDocument(db: Queryable, user: User, rawId: unknown) {
  const row = await getDocument(db, user.id, parseDocumentId(rawId))
  const role = row && roleFor(row)
  if (!row || !role) throw new NotFound()
  return { row, role }
}

export async function retrieveDocument(
  db: Db,
  user: User,
  rawId: unknown,
): Promise<DocumentDetail> {
  const { row, role } = await getAccessibleDocument(db, user, rawId)
  await insertLinkTrace(db, row.id, user.id)
  return {
    ...summarize(row, role),
    content: row.content,
    version: row.version,
    abilities: getAbilities(role),
    viewerId: user.id,
    linkReach: row.link_reach,
    linkRole: row.link_role,
  }
}

/** Renames with { title }, or saves with { content, version }. */
export async function updateDocument(
  db: Db,
  user: User,
  rawId: unknown,
  body: unknown,
): Promise<{ title: string; version: number }> {
  const { row, role } = await getAccessibleDocument(db, user, rawId)
  if (!getAbilities(role).update) throw new PermissionDenied()
  const change = parseUpdate(body)

  if ('title' in change) {
    const title = parseTitle(change.title)
    await updateTitle(db, row.id, title)
    return { title, version: row.version }
  }

  const content = parseContent(change.content)
  const version = await updateContent(db, row.id, content, change.version)
  if (version === null) {
    throw new Conflict('Someone else changed this document since you opened it.')
  }
  return { title: row.title, version }
}

/** For sharing actions: 404 without access, 403 for anyone but an owner. */
async function getOwnedDocument(db: Queryable, user: User, rawId: unknown) {
  const document = await getAccessibleDocument(db, user, rawId)
  if (!getAbilities(document.role).manageSharing) throw new PermissionDenied()
  return document
}

export async function updateLinkConfiguration(
  db: Db,
  user: User,
  rawId: unknown,
  body: unknown,
): Promise<{ linkReach: LinkReach; linkRole: LinkRole }> {
  const { row } = await getOwnedDocument(db, user, rawId)
  const link = parseLinkConfiguration(body)
  await updateLink(db, row.id, link.linkReach, link.linkRole)
  return link
}

export async function deleteDocument(db: Db, user: User, rawId: unknown): Promise<void> {
  const { row } = await getOwnedDocument(db, user, rawId)
  await deleteDocumentRow(db, row.id)
}

export async function listAccesses(db: Db, user: User, rawId: unknown): Promise<Access[]> {
  const { row } = await getOwnedDocument(db, user, rawId)
  return listAccessRows(db, row.id)
}

export async function createAccess(
  db: Db,
  user: User,
  rawId: unknown,
  body: unknown,
): Promise<Access[]> {
  const { row } = await getOwnedDocument(db, user, rawId)
  const { email, role } = parseNewAccess(body)
  return db.transaction(async (tx) => {
    // A new address gets an account, named after the part before the @.
    await insertUser(tx, email.split('@')[0], email)
    const invited = await getUserByEmail(tx, email)
    if (!invited || !(await insertAccess(tx, row.id, invited.id, role))) {
      throw new Conflict('That person already has access.')
    }
    return listAccessRows(tx, row.id)
  })
}

/** Changes or removes one member, never leaving the document without an owner. */
async function changeAccess(
  db: Db,
  user: User,
  rawId: unknown,
  rawAccessId: unknown,
  keepsOwner: boolean,
  apply: (tx: Queryable, accessId: string) => Promise<void>,
): Promise<Access[]> {
  const documentId = parseDocumentId(rawId)
  const accessId = parseAccessId(rawAccessId)
  return db.transaction(async (tx) => {
    await lockDocument(tx, documentId)
    // Checked after the lock: another owner may just have removed this one.
    await getOwnedDocument(tx, user, documentId)
    const accesses = await listAccessRows(tx, documentId)
    const access = accesses.find((candidate) => candidate.id === accessId)
    if (!access) throw new NotFound()
    const owners = accesses.filter((candidate) => candidate.role === 'owner').length
    if (access.role === 'owner' && !keepsOwner && owners === 1) {
      throw new Conflict('A document needs at least one owner.')
    }
    await apply(tx, accessId)
    return listAccessRows(tx, documentId)
  })
}

export async function updateAccess(
  db: Db,
  user: User,
  rawId: unknown,
  rawAccessId: unknown,
  body: unknown,
): Promise<Access[]> {
  const { role } = parseAccessChange(body)
  return changeAccess(db, user, rawId, rawAccessId, role === 'owner', (tx, accessId) =>
    updateAccessRole(tx, accessId, role),
  )
}

export async function deleteAccess(
  db: Db,
  user: User,
  rawId: unknown,
  rawAccessId: unknown,
): Promise<Access[]> {
  return changeAccess(db, user, rawId, rawAccessId, false, deleteAccessRow)
}
