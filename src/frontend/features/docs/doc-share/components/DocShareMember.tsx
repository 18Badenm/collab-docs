// La Suite: doc-share/components/DocShareMember.tsx
import type { Access, Role } from '../../doc-management/types'

interface Props {
  access: Access
  lastOwner: boolean
  disabled: boolean
  onRoleChange: (role: Role) => void
  onRemove: () => void
}

export function DocShareMember({ access, lastOwner, disabled, onRoleChange, onRemove }: Props) {
  return (
    <li>
      <span>
        {access.userName} <small className="muted">{access.email}</small>
      </span>
      <select
        aria-label={`Role of ${access.userName}`}
        value={access.role}
        disabled={disabled || lastOwner}
        onChange={(event) => onRoleChange(event.target.value as Role)}
      >
        <option value="reader">Reader</option>
        <option value="editor">Editor</option>
        <option value="owner">Owner</option>
      </select>
      <button
        type="button"
        aria-label={`Remove ${access.userName}`}
        disabled={disabled || lastOwner}
        onClick={onRemove}
      >
        Remove
      </button>
    </li>
  )
}
