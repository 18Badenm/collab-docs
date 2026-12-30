// Same wording for unknown and forbidden documents. La Suite: pages/404.tsx
import Link from 'next/link'

export default function NotFoundPage() {
  return (
    <main className="narrow">
      <h1>Page not found</h1>
      <p>It does not exist, or you do not have access to it.</p>
      <Link href="/">Go to your documents</Link>
    </main>
  )
}
