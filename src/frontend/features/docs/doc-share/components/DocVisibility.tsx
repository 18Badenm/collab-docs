// La Suite: doc-share/components/DocVisibility.tsx
import { useState } from 'react'
import { useAction } from '@/frontend/api/useAction'
import { updateDocLink } from '../../doc-management/api'
import type { LinkReach, LinkRole } from '../../doc-management/types'

interface Props {
  id: string
  linkReach: LinkReach
  linkRole: LinkRole
}

export function DocVisibility(props: Props) {
  const [link, setLink] = useState({ linkReach: props.linkReach, linkRole: props.linkRole })
  const { pending, error, run } = useAction()

  const save = (next: typeof link) =>
    void run(async () => setLink(await updateDocLink(props.id, next)))

  return (
    <fieldset disabled={pending}>
      <legend>Link access</legend>
      <select
        aria-label="Who can open the link"
        value={link.linkReach}
        onChange={(event) => save({ ...link, linkReach: event.target.value as LinkReach })}
      >
        <option value="restricted">Restricted: only people added above</option>
        <option value="authenticated">Anyone signed in with the link</option>
      </select>
      {link.linkReach === 'authenticated' && (
        <select
          aria-label="What people with the link can do"
          value={link.linkRole}
          onChange={(event) => save({ ...link, linkRole: event.target.value as LinkRole })}
        >
          <option value="reader">Can read</option>
          <option value="editor">Can edit</option>
        </select>
      )}
      {error && <p role="alert">{error}</p>}
    </fieldset>
  )
}
