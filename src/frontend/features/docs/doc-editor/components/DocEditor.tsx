// La Suite: doc-editor/components/DocEditor.tsx
import { EditorContent, useEditor, type Content } from '@tiptap/react'
import { useEffect } from 'react'
import { extensions } from '../extensions'
import { useSaveDoc } from '../hook/useSaveDoc'
import { Toolbar } from './Toolbar'

interface Props {
  id: string
  content: unknown
  version: number
  editable: boolean
}

export function DocEditor({ id, content, version, editable }: Props) {
  const { state, change, retry } = useSaveDoc(id, version)
  const canEdit = editable && state.status !== 'stopped'
  const editor = useEditor({
    extensions,
    content: content as Content,
    editable,
    // The page is rendered on the server, where there is no editor.
    immediatelyRender: false,
    editorProps: { attributes: { 'aria-label': 'Document content' } },
    onUpdate: ({ editor }) => change(editor.getJSON()),
  })

  useEffect(() => {
    // `false`: switching to read-only must not count as an edit.
    editor?.setEditable(canEdit, false)
  }, [editor, canEdit])

  if (!editor) return <p className="muted">Loading editor…</p>

  return (
    <>
      {editable && (
        <>
          {canEdit && <Toolbar editor={editor} />}
          <p className="save-state" role={'message' in state ? 'alert' : 'status'}>
            {'message' in state ? state.message : state.status === 'saving' ? 'Saving…' : 'Saved'}
            {state.status === 'failed' && (
              <button type="button" onClick={() => void retry()}>
                Try again
              </button>
            )}
          </p>
        </>
      )}
      <EditorContent editor={editor} className="editor" />
    </>
  )
}
