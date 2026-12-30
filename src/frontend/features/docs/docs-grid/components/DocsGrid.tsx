// La Suite: docs-grid/components/DocsGrid.tsx
import type { DocumentSummary } from '@/frontend/features/docs/doc-management/types'
import { DocsGridItem } from './DocsGridItem'

function Section(props: { heading: string; empty: string; documents: DocumentSummary[] }) {
  return (
    <section>
      <h2>{props.heading}</h2>
      {props.documents.length === 0 ? (
        <p className="muted">{props.empty}</p>
      ) : (
        <ul className="docs">
          {props.documents.map((document) => (
            <DocsGridItem key={document.id} document={document} />
          ))}
        </ul>
      )}
    </section>
  )
}

export function DocsGrid(props: { owned: DocumentSummary[]; shared: DocumentSummary[] }) {
  return (
    <>
      <Section heading="My documents" empty="No documents yet. Create one or import a file." documents={props.owned} />
      <Section heading="Shared with me" empty="Nothing shared with you yet." documents={props.shared} />
    </>
  )
}
