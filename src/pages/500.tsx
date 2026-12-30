// La Suite: pages/500.tsx
import Link from 'next/link'

export default function ServerErrorPage() {
  return (
    <main className="narrow">
      <h1>Something went wrong</h1>
      <p>Please try again in a moment.</p>
      <Link href="/">Go to your documents</Link>
    </main>
  )
}
