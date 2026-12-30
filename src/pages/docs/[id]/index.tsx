// This URL is also the shareable link. La Suite: pages/docs/[id]/index.tsx
import type { GetServerSideProps, InferGetServerSidePropsType } from 'next'
import Head from 'next/head'
import Link from 'next/link'
import { retrieveDocument } from '@/backend/core/api/viewsets'
import { getCurrentUser } from '@/backend/core/authentication'
import { getDb } from '@/backend/core/db'
import { NotFound } from '@/backend/core/errors'
import { DocEditor } from '@/frontend/features/docs/doc-editor/components/DocEditor'
import { DocTitle } from '@/frontend/features/docs/doc-header/components/DocTitle'
import { DocShareModal } from '@/frontend/features/docs/doc-share/components/DocShareModal'

export const getServerSideProps = (async ({ req, params, resolvedUrl }) => {
  const db = await getDb()
  const user = await getCurrentUser(db, req.cookies)
  if (!user) {
    const destination = `/login?next=${encodeURIComponent(resolvedUrl)}`
    return { redirect: { destination, permanent: false } }
  }
  try {
    return { props: { document: await retrieveDocument(db, user, params?.id) } }
  } catch (error) {
    if (error instanceof NotFound) return { notFound: true }
    throw error
  }
}) satisfies GetServerSideProps

export default function DocumentPage({
  document,
}: InferGetServerSidePropsType<typeof getServerSideProps>) {
  const editable = document.abilities.update
  return (
    <main>
      <Head>
        <title>{`${document.title} · Collab Docs`}</title>
      </Head>
      <nav>
        <Link href="/">← All documents</Link>
        <span className="muted">
          Your role: {document.role}
          {editable ? '' : ' (read only)'}
        </span>
        {document.abilities.manageSharing && <DocShareModal key={document.id} id={document.id} title={document.title} primary />}
      </nav>
      {/* The key gives each document its own editor and save state. */}
      <DocTitle key={`title-${document.id}`} id={document.id} title={document.title} editable={editable} />
      <DocEditor
        key={document.id}
        id={document.id}
        content={document.content}
        version={document.version}
        editable={editable}
      />
    </main>
  )
}
