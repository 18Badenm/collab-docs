// The editor schema, shared by the browser, the save check and the importer.
// La Suite: the schema in BlockNoteEditor.tsx
import StarterKit from '@tiptap/starter-kit'
import { PageBreak } from './page-break'

export function isSafeHref(href: unknown): boolean {
  return typeof href === 'string' && /^(https?:|mailto:)/i.test(href)
}

export const extensions = [
  StarterKit.configure({
    link: { openOnClick: false, isAllowedUri: (url) => isSafeHref(url) },
    // Would add a paragraph to some documents just by opening them.
    trailingNode: false,
  }),
  PageBreak,
]
