// Google's own button. https://developers.google.com/identity/gsi/web/reference/js-reference
import Script from 'next/script'
import { useRef, useState } from 'react'

interface GoogleIdentityServices {
  initialize(config: {
    client_id: string
    callback: (response: { credential: string }) => void
  }): void
  renderButton(parent: HTMLElement, options: Record<string, string | number>): void
}

declare global {
  interface Window {
    google?: { accounts: { id: GoogleIdentityServices } }
  }
}

type Props = { clientId: string; onCredential: (credential: string) => void }

export function GoogleButton({ clientId, onCredential }: Props) {
  const container = useRef<HTMLDivElement>(null)
  const [failed, setFailed] = useState(false)

  function render() {
    if (!window.google || !container.current) return
    const { id } = window.google.accounts
    id.initialize({
      client_id: clientId,
      callback: ({ credential }) => onCredential(credential),
    })
    id.renderButton(container.current, {
      theme: 'outline',
      size: 'large',
      text: 'signin_with',
      width: Math.min(container.current.clientWidth, 400),
    })
  }

  return (
    <>
      {/* onReady also runs when returning to this page with the script already loaded. */}
      <Script
        src="https://accounts.google.com/gsi/client"
        onReady={render}
        onError={() => setFailed(true)}
      />
      <div ref={container} className="google-button" />
      {failed && <p role="alert">Google sign-in could not be loaded. Check your connection or ad blocker.</p>}
    </>
  )
}
