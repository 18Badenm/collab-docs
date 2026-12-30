// Owner only. La Suite: doc-management/components/ModalRemoveDoc.tsx
import { useRouter } from 'next/router'
import { useRef } from 'react'
import { useAction } from '@/frontend/api/useAction'
import { deleteDoc } from './api'

export function DeleteDocButton({ id, title }: { id: string; title: string }) {
  const router = useRouter()
  const dialog = useRef<HTMLDialogElement>(null)
  const { pending, error, run } = useAction()

  return (
    <>
      <button type="button" onClick={() => dialog.current?.showModal()}>
        Delete
      </button>
      <dialog ref={dialog} aria-labelledby={`delete-${id}`}>
        <h2 id={`delete-${id}`}>Delete “{title}”?</h2>
        <p>It is removed for everyone it is shared with. This cannot be undone.</p>
        {error && <p role="alert">{error}</p>}
        <footer>
          <button type="button" onClick={() => dialog.current?.close()}>
            Cancel
          </button>
          <button
            type="button"
            className="danger"
            disabled={pending}
            onClick={() =>
              void run(async () => {
                await deleteDoc(id)
                dialog.current?.close()
                // Reloads the list from the server.
                await router.replace(router.asPath)
              })
            }
          >
            Delete document
          </button>
        </footer>
      </dialog>
    </>
  )
}
