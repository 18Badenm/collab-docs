// La Suite: docs-grid/components/DocsGridItem.tsx
import Link from 'next/link'
import { DeleteDocButton } from '@/frontend/features/docs/doc-management/DeleteDocButton'
import { DocShareModal } from '@/frontend/features/docs/doc-share/components/DocShareModal'
import type { DocumentSummary } from '@/frontend/features/docs/doc-management/types'

// Fixed locale and time zone, so server and browser render the same text.
const dateFormat = new Intl.DateTimeFormat('en-US', { dateStyle: 'medium', timeZone: 'UTC' })

export function DocsGridItem({ document }: { document: DocumentSummary }) {
  return (
    <li>
      <Link href={`/docs/${document.id}`}>{document.title}</Link>
      <span>
        {document.role === 'owner' ? 'Owner' : `${document.role}, owned by ${document.ownerName}`}
        {' · '}
        {dateFormat.format(new Date(document.updatedAt))}
      </span>
      {document.role === 'owner' && (
        <div className="row-actions">
          <DocShareModal id={document.id} title={document.title} />
          <DeleteDocButton id={document.id} title={document.title} />
        </div>
      )}
    </li>
  )
}
