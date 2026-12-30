// La Suite: pages/login/index.tsx
import type { GetServerSideProps, InferGetServerSidePropsType } from 'next'
import { getCurrentUser, safeNextPath } from '@/backend/core/authentication'
import { getDb } from '@/backend/core/db'
import { listDemoUsers } from '@/backend/core/models'
import { UserPicker } from '@/frontend/features/auth/components/UserPicker'

export const getServerSideProps = (async ({ req, query }) => {
  const db = await getDb()
  const nextPath = safeNextPath(query.next)
  if (await getCurrentUser(db, req.cookies)) {
    return { redirect: { destination: nextPath, permanent: false } }
  }
  const googleClientId = process.env.GOOGLE_CLIENT_ID || null
  return { props: { users: await listDemoUsers(db), nextPath, googleClientId } }
}) satisfies GetServerSideProps

export default function Login(props: InferGetServerSidePropsType<typeof getServerSideProps>) {
  return (
    <main className="narrow">
      <h1>Collab Docs</h1>
      <UserPicker {...props} />
    </main>
  )
}
