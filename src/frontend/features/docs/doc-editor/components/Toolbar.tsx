// La Suite: BlockNoteToolBar/BlockNoteToolbar.tsx
import type { ChainedCommands } from '@tiptap/core'
import { useEditorState, type Editor } from '@tiptap/react'

interface Item {
  label: string
  title: string
  run: (chain: ChainedCommands) => ChainedCommands
  active?: (editor: Editor) => boolean
}

const heading = (level: 1 | 2 | 3): Item => ({
  label: `H${level}`,
  title: `Heading ${level}`,
  run: (chain) => chain.toggleHeading({ level }),
  active: (editor) => editor.isActive('heading', { level }),
})

const ITEMS: Item[] = [
  { label: 'B', title: 'Bold', run: (c) => c.toggleBold(), active: (e) => e.isActive('bold') },
  { label: 'I', title: 'Italic', run: (c) => c.toggleItalic(), active: (e) => e.isActive('italic') },
  {
    label: 'U',
    title: 'Underline',
    run: (c) => c.toggleUnderline(),
    active: (e) => e.isActive('underline'),
  },
  {
    label: 'Text',
    title: 'Paragraph',
    run: (c) => c.setParagraph(),
    active: (e) => e.isActive('paragraph'),
  },
  heading(1),
  heading(2),
  heading(3),
  {
    label: '• List',
    title: 'Bulleted list',
    run: (c) => c.toggleBulletList(),
    active: (e) => e.isActive('bulletList'),
  },
  {
    label: '1. List',
    title: 'Numbered list',
    run: (c) => c.toggleOrderedList(),
    active: (e) => e.isActive('orderedList'),
  },
  { label: 'Insert page break', title: 'Insert page break', run: (c) => c.insertPageBreak() },
]

export function Toolbar({ editor }: { editor: Editor }) {
  const active = useEditorState({
    editor,
    selector: ({ editor }) => ITEMS.map((item) => item.active?.(editor) ?? false),
  })

  return (
    <div className="toolbar" role="toolbar" aria-label="Formatting">
      {ITEMS.map((item, index) => (
        <button
          key={item.title}
          type="button"
          aria-label={item.title}
          title={item.title}
          aria-pressed={item.active ? active[index] : undefined}
          // Keeps the text selection while clicking.
          onMouseDown={(event) => event.preventDefault()}
          onClick={() => item.run(editor.chain().focus()).run()}
        >
          {item.label}
        </button>
      ))}
    </div>
  )
}
