// La Suite: doc-management/components/NewDocButton.tsx
import { useRouter } from 'next/router'
import { useAction } from '@/frontend/api/useAction'
import { createDoc } from './api'

export function NewDocButton() {
  const router = useRouter()
  const { pending, error, run } = useAction()

  return (
    <div>
      <button
        type="button"
        className="primary"
        disabled={pending}
        onClick={() =>
          run(async () => {
            const { id } = await createDoc()
            await router.push(`/docs/${id}`)
          })
        }
      >
        New document
      </button>
      {error && <p role="alert">{error}</p>}
    </div>
  )
}
