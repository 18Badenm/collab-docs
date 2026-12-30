// La Suite: pages/index.tsx
import type { GetServerSideProps, InferGetServerSidePropsType } from 'next'
import { useRouter } from 'next/router'
import { listDocuments } from '@/backend/core/api/viewsets'
import { getCurrentUser } from '@/backend/core/authentication'
import { getDb } from '@/backend/core/db'
import { useAction } from '@/frontend/api/useAction'
import { logout } from '@/frontend/features/docs/doc-management/api'
import { ImportButton } from '@/frontend/features/docs/doc-management/ImportButton'
import { NewDocButton } from '@/frontend/features/docs/doc-management/NewDocButton'
import { DocsGrid } from '@/frontend/features/docs/docs-grid/components/DocsGrid'

export const getServerSideProps = (async ({ req }) => {
  const db = await getDb()
  const user = await getCurrentUser(db, req.cookies)
  if (!user) return { redirect: { destination: '/login', permanent: false } }
  return { props: { userName: user.name, ...(await listDocuments(db, user)) } }
}) satisfies GetServerSideProps

export default function Home(props: InferGetServerSidePropsType<typeof getServerSideProps>) {
  const router = useRouter()
  const { pending, error, run } = useAction()

  return (
    <main>
      <header>
        <h1>Collab Docs</h1>
        <div>
          <span className="muted">Signed in as {props.userName} </span>
          <button
            type="button"
            disabled={pending}
            onClick={() =>
              run(async () => {
                await logout()
                await router.push('/login')
              })
            }
          >
            Sign out
          </button>
        </div>
      </header>
      {error && <p role="alert">{error}</p>}
      <div className="actions">
        <NewDocButton />
        <ImportButton />
      </div>
      <DocsGrid owned={props.owned} shared={props.shared} />
    </main>
  )
}
