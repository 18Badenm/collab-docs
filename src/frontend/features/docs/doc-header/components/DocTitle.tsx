// La Suite: doc-header/components/DocTitle.tsx
import { useRef, useState } from 'react'
import { useAction } from '@/frontend/api/useAction'
import { renameDoc } from '../../doc-management/api'

interface Props {
  id: string
  title: string
  editable: boolean
}

export function DocTitle({ id, title, editable }: Props) {
  const [value, setValue] = useState(title)
  const saved = useRef(title)
  const { error, run } = useAction()

  if (!editable) return <h1>{title}</h1>

  function save() {
    if (value === saved.current) return
    void run(async () => {
      const result = await renameDoc(id, value)
      saved.current = result.title
      setValue(result.title)
    })
  }

  return (
    <>
      <input
        className="title"
        aria-label="Document title"
        value={value}
        maxLength={200}
        onChange={(event) => setValue(event.target.value)}
        onBlur={save}
        onKeyDown={(event) => {
          if (event.key === 'Enter') event.currentTarget.blur()
        }}
      />
      {error && <p role="alert">{error}</p>}
    </>
  )
}
