// La Suite: doc-management/hooks/useImport.tsx
import { useRouter } from 'next/router'
import { useState } from 'react'
import { ACCEPTED_FILES, fileSizeProblem } from '@/backend/core/upload-limits'
import { useAction } from '@/frontend/api/useAction'
import { importDoc } from './api'

export function ImportButton() {
  const router = useRouter()
  const { pending, error, run } = useAction()
  const [rejected, setRejected] = useState('')

  function upload(file: File) {
    const problem = !ACCEPTED_FILES.test(file.name)
      ? 'Only .txt and .md files can be imported.'
      : fileSizeProblem(file.name, file.size)
    setRejected(problem)
    if (problem) return
    void run(async () => {
      const { id } = await importDoc(file)
      await router.push(`/docs/${id}`)
    })
  }

  return (
    <div className="import">
      <label>
        Import file
        <input
          type="file"
          accept=".txt,.md"
          aria-describedby="import-hint"
          disabled={pending}
          onChange={(event) => {
            const file = event.target.files?.[0]
            // Cleared, so choosing the same file again still triggers an import.
            event.target.value = ''
            if (file) upload(file)
          }}
        />
      </label>
      <span id="import-hint" className="muted">
        .txt up to 1 MB, .md up to 256 KB
      </span>
      {(rejected || error) && <p role="alert">{rejected || error}</p>}
    </div>
  )
}
