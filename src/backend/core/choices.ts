// La Suite: core/choices.py (we leave out commenter, administrator and public)

/** Ordered from weakest to strongest. */
export const ROLES = ['reader', 'editor', 'owner'] as const
export type Role = (typeof ROLES)[number]
export type LinkRole = Exclude<Role, 'owner'>
export type LinkReach = 'restricted' | 'authenticated'

export function maxRole(...roles: (Role | null)[]): Role | null {
  let best: Role | null = null
  for (const role of roles) {
    if (role && (!best || ROLES.indexOf(role) > ROLES.indexOf(best))) best = role
  }
  return best
}
