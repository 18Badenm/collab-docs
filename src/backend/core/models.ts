// The only file with application SQL. Every query is parameterised. La Suite: core/models.py
import type { LinkReach, LinkRole, Role } from './choices'
import type { Queryable } from './db'

export interface User {
  id: string
  name: string
  email: string
}

export interface DocumentRow {
  id: string
  title: string
  content: unknown
  version: number
  link_reach: LinkReach
  link_role: LinkRole
  updated_at: Date
  /** The role given to this user by name, not counting the link. */
  named_role: Role | null
  owner_name: string | null
}

/** Accesses and link traces go with it (ON DELETE CASCADE). */
export async function deleteDocumentRow(db: Queryable, documentId: string): Promise<void> {
  await db.query('DELETE FROM documents WHERE id = $1', [documentId])
}

/** Only the seeded demo users: invited addresses are never listed. */
export async function listDemoUsers(db: Queryable): Promise<User[]> {
  const sql = 'SELECT id, name, email FROM users WHERE is_demo ORDER BY name'
  return (await db.query<User>(sql)).rows
}

export async function getUserByEmail(db: Queryable, email: string): Promise<User | null> {
  const sql = 'SELECT id, name, email FROM users WHERE email = $1'
  return (await db.query<User>(sql, [email])).rows[0] ?? null
}

export async function insertUser(db: Queryable, name: string, email: string): Promise<void> {
  await db.query('INSERT INTO users (name, email) VALUES ($1, $2) ON CONFLICT (email) DO NOTHING', [
    name,
    email,
  ])
}

export interface GoogleIdentity {
  sub: string
  email: string
  name: string
}

/**
 * Finds the account by Google id, or creates it. An invited address is linked on first sign-in.
 * Returns null when the address belongs to a demo user or to a different Google account.
 */
export async function upsertGoogleUser(
  db: Queryable,
  { sub, email, name }: GoogleIdentity,
): Promise<User | null> {
  const known = await db.query<User>(
    'UPDATE users SET name = $2 WHERE google_sub = $1 RETURNING id, name, email',
    [sub, name],
  )
  if (known.rows[0]) return known.rows[0]
  const { rows } = await db.query<User>(
    `INSERT INTO users (name, email, google_sub) VALUES ($1, $2, $3)
     ON CONFLICT (email) DO UPDATE SET name = excluded.name, google_sub = excluded.google_sub
       WHERE NOT users.is_demo
         AND (users.google_sub IS NULL OR users.google_sub = excluded.google_sub)
     RETURNING id, name, email`,
    [name, email, sub],
  )
  return rows[0] ?? null
}

export async function getUser(db: Queryable, id: string): Promise<User | null> {
  const { rows } = await db.query<User>('SELECT id, name, email FROM users WHERE id = $1', [id])
  return rows[0] ?? null
}

const SELECT_DOCUMENT = `
  SELECT d.id, d.title, d.content, d.version, d.link_reach, d.link_role, d.updated_at,
         a.role AS named_role,
         (SELECT string_agg(u.name, ', ' ORDER BY u.name)
            FROM document_accesses o JOIN users u ON u.id = o.user_id
           WHERE o.document_id = d.id AND o.role = 'owner') AS owner_name
    FROM documents d
    LEFT JOIN document_accesses a ON a.document_id = d.id AND a.user_id = $1`

export async function getDocument(
  db: Queryable,
  userId: string,
  documentId: string,
): Promise<DocumentRow | null> {
  const { rows } = await db.query<DocumentRow>(`${SELECT_DOCUMENT} WHERE d.id = $2`, [
    userId,
    documentId,
  ])
  return rows[0] ?? null
}

/** Documents with a named access, plus visited documents whose link is still open. */
export async function listAccessibleDocuments(
  db: Queryable,
  userId: string,
): Promise<DocumentRow[]> {
  const { rows } = await db.query<DocumentRow>(
    `${SELECT_DOCUMENT}
      WHERE a.id IS NOT NULL
         OR (d.link_reach <> 'restricted' AND EXISTS (
               SELECT 1 FROM link_traces t WHERE t.document_id = d.id AND t.user_id = $1))
      ORDER BY d.updated_at DESC, d.id`,
    [userId],
  )
  return rows
}

export async function insertDocument(
  db: Queryable,
  title: string,
  content: unknown,
): Promise<string> {
  const { rows } = await db.query<{ id: string }>(
    'INSERT INTO documents (title, content) VALUES ($1, $2) RETURNING id',
    [title, JSON.stringify(content)],
  )
  return rows[0].id
}

/** Returns false when the user already is a member. */
export async function insertAccess(
  db: Queryable,
  documentId: string,
  userId: string,
  role: Role,
): Promise<boolean> {
  const { rows } = await db.query(
    `INSERT INTO document_accesses (document_id, user_id, role) VALUES ($1, $2, $3)
     ON CONFLICT (document_id, user_id) DO NOTHING
     RETURNING id`,
    [documentId, userId, role],
  )
  return rows.length === 1
}

export async function insertLinkTrace(
  db: Queryable,
  documentId: string,
  userId: string,
): Promise<void> {
  await db.query(
    'INSERT INTO link_traces (document_id, user_id) VALUES ($1, $2) ON CONFLICT DO NOTHING',
    [documentId, userId],
  )
}

export async function updateTitle(db: Queryable, id: string, title: string): Promise<void> {
  await db.query('UPDATE documents SET title = $2, updated_at = now() WHERE id = $1', [id, title])
}

/** Returns the new version, or null when `version` is no longer the current one. */
export async function updateContent(
  db: Queryable,
  id: string,
  content: unknown,
  version: number,
): Promise<number | null> {
  const { rows } = await db.query<{ version: number }>(
    `UPDATE documents SET content = $2, version = version + 1, updated_at = now()
      WHERE id = $1 AND version = $3
      RETURNING version`,
    [id, JSON.stringify(content), version],
  )
  return rows[0]?.version ?? null
}

export interface Access {
  id: string
  userId: string
  userName: string
  email: string
  role: Role
}

export async function listAccesses(db: Queryable, documentId: string): Promise<Access[]> {
  const { rows } = await db.query<Access>(
    `SELECT a.id, a.user_id AS "userId", u.name AS "userName", u.email, a.role
       FROM document_accesses a JOIN users u ON u.id = a.user_id
      WHERE a.document_id = $1
      ORDER BY u.name`,
    [documentId],
  )
  return rows
}

/** Held until the transaction ends, so two member changes on one document cannot interleave. */
export async function lockDocument(db: Queryable, documentId: string): Promise<void> {
  await db.query('SELECT 1 FROM documents WHERE id = $1 FOR UPDATE', [documentId])
}

export async function updateAccessRole(db: Queryable, accessId: string, role: Role): Promise<void> {
  await db.query('UPDATE document_accesses SET role = $2 WHERE id = $1', [accessId, role])
}

export async function deleteAccess(db: Queryable, accessId: string): Promise<void> {
  await db.query('DELETE FROM document_accesses WHERE id = $1', [accessId])
}

export async function updateLink(
  db: Queryable,
  documentId: string,
  reach: LinkReach,
  role: LinkRole,
): Promise<void> {
  await db.query(
    'UPDATE documents SET link_reach = $2, link_role = $3, updated_at = now() WHERE id = $1',
    [documentId, reach, role],
  )
}
