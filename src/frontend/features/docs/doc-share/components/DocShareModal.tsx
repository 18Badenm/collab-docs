// Owner only. La Suite: doc-share/components/DocShareModal.tsx
import { useRouter } from 'next/router'
import { useRef, useState } from 'react'
import { useAction } from '@/frontend/api/useAction'
import {
  createDocAccess,
  deleteDocAccess,
  getDoc,
  getDocAccesses,
  getUsers,
  updateDocAccess,
} from '../../doc-management/api'
import type { Access, DocumentDetail, Role, User } from '../../doc-management/types'
import { DocShareMember } from './DocShareMember'
import { DocVisibility } from './DocVisibility'

type Props = { id: string; title: string; primary?: boolean }

/** Used on the document page and on each row of "My documents". */
export function DocShareModal({ id, title, primary }: Props) {
  const router = useRouter()
  const dialog = useRef<HTMLDialogElement>(null)
  const [detail, setDetail] = useState<DocumentDetail | null>(null)
  const [members, setMembers] = useState<Access[]>([])
  const [users, setUsers] = useState<User[]>([])
  const [email, setEmail] = useState('')
  const [role, setRole] = useState<Role>('reader')
  const [copied, setCopied] = useState('')
  const { pending, error, run } = useAction()

  const suggestions = users.filter((user) => !members.some((member) => member.userId === user.id))
  const owners = members.filter((member) => member.role === 'owner').length

  function open() {
    setCopied('')
    dialog.current?.showModal()
    void run(async () => {
      const [loaded, accesses, others] = await Promise.all([
        getDoc(id),
        getDocAccesses(id),
        getUsers(),
      ])
      setDetail(loaded)
      setMembers(accesses)
      setUsers(others)
    })
  }

  /** Applies a member change. If it took away this user's ownership, the page is reloaded. */
  const change = (action: () => Promise<Access[]>, member: Access) =>
    void run(async () => {
      const next = await action()
      const isSelf = member.userId === detail?.viewerId
      if (isSelf && !next.some((a) => a.userId === member.userId && a.role === 'owner')) {
        router.reload()
        return
      }
      setMembers(next)
    })

  async function copyLink() {
    const url = `${window.location.origin}/docs/${id}`
    try {
      await navigator.clipboard.writeText(url)
      setCopied('Link copied.')
    } catch (cause) {
      console.error(cause)
      setCopied(`Could not copy. The link is ${url}`)
    }
  }

  return (
    <>
      <button type="button" className={primary ? 'primary' : undefined} onClick={open}>
        Share
      </button>
      <dialog ref={dialog} aria-labelledby={`share-${id}`}>
        <h2 id={`share-${id}`}>Share “{title}”</h2>

        <form
          className="share-add"
          onSubmit={(event) => {
            event.preventDefault()
            void run(async () => {
              setMembers(await createDocAccess(id, email, role))
              setEmail('')
            })
          }}
        >
          <input
            type="email"
            required
            aria-label="Email of the person to add"
            placeholder="Email address"
            list="share-suggestions"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
          />
          <datalist id="share-suggestions">
            {suggestions.map((user) => (
              <option key={user.id} value={user.email} />
            ))}
          </datalist>
          <select
            aria-label="Role for the new person"
            value={role}
            onChange={(event) => setRole(event.target.value as Role)}
          >
            <option value="reader">Reader</option>
            <option value="editor">Editor</option>
            <option value="owner">Owner</option>
          </select>
          <button type="submit" disabled={pending}>
            Add
          </button>
        </form>
        <p className="muted">
          No email is sent. They sign in with Google using this Gmail or Workspace address.
        </p>
        {error && <p role="alert">{error}</p>}

        <ul className="members" aria-label="People with access">
          {members.map((member) => (
            <DocShareMember
              key={member.id}
              access={member}
              lastOwner={member.role === 'owner' && owners === 1}
              disabled={pending}
              onRoleChange={(next) =>
                change(() => updateDocAccess(id, member.id, next), member)
              }
              onRemove={() => change(() => deleteDocAccess(id, member.id), member)}
            />
          ))}
        </ul>

        {detail && (
          <DocVisibility id={id} linkReach={detail.linkReach} linkRole={detail.linkRole} />
        )}

        <footer>
          <button type="button" onClick={() => void copyLink()}>
            Copy link
          </button>
          <span role="status">{copied}</span>
          <button type="button" onClick={() => dialog.current?.close()}>
            Done
          </button>
        </footer>
      </dialog>
    </>
  )
}
