// La Suite: Document.get_abilities, core/api/permissions.py
import { maxRole, type LinkReach, type LinkRole, type Role } from '../choices'

export interface Link {
  linkReach: LinkReach
  linkRole: LinkRole
}

export interface Abilities {
  retrieve: boolean
  update: boolean
  manageSharing: boolean
}

/** The highest of the named role and, when the link is open, the link role. */
export function effectiveRole(namedRole: Role | null, link: Link): Role | null {
  return maxRole(namedRole, link.linkReach === 'restricted' ? null : link.linkRole)
}

export function getAbilities(role: Role | null): Abilities {
  return {
    retrieve: role !== null,
    update: role === 'editor' || role === 'owner',
    manageSharing: role === 'owner',
  }
}
