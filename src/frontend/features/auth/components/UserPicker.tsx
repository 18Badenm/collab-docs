// La Suite: features/auth/components/ButtonLogin.tsx
import { useRouter } from 'next/router'
import { useAction } from '@/frontend/api/useAction'
import { login } from '@/frontend/features/docs/doc-management/api'
import type { User } from '@/frontend/features/docs/doc-management/types'
import { GoogleButton } from './GoogleButton'

type Props = { users: User[]; nextPath: string; googleClientId: string | null }

export function UserPicker({ users, nextPath, googleClientId }: Props) {
  const router = useRouter()
  const { pending, error, run } = useAction()

  const signIn = (who: Parameters<typeof login>[0]) =>
    void run(async () => {
      await login(who)
      await router.push(nextPath)
    })

  return (
    <>
      {googleClientId && (
        <GoogleButton
          clientId={googleClientId}
          onCredential={(credential) => signIn({ credential })}
        />
      )}
      {error && <p role="alert">{error}</p>}
      <p className="muted">
        {googleClientId ? 'Or try a demo user.' : 'Choose a demo user.'} Anyone can use these, so
        keep to dummy data.
      </p>
      <ul className="user-list">
        {users.map((user) => (
          <li key={user.id}>
            <button
              type="button"
              disabled={pending}
              onClick={() => signIn({ userId: user.id })}
            >
              Sign in as {user.name}
            </button>
          </li>
        ))}
      </ul>
    </>
  )
}
