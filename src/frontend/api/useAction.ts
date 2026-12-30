// Runs one user action at a time and keeps the error message to show.
import { useState } from 'react'
import { APIError } from './fetchApi'

export function useAction() {
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')

  async function run(action: () => Promise<unknown>) {
    setPending(true)
    setError('')
    try {
      await action()
    } catch (cause) {
      console.error(cause)
      setError(cause instanceof APIError ? cause.message : 'Something went wrong.')
    } finally {
      setPending(false)
    }
  }

  return { pending, error, run }
}
