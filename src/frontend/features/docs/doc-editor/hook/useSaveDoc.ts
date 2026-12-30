// Autosave after a pause in typing, one save at a time. La Suite has no counterpart (they sync live).
import { useEffect, useRef, useState } from 'react'
import { APIError } from '@/frontend/api/fetchApi'
import { saveDocContent } from '../../doc-management/api'

const DELAY_MS = 800

export type SaveState =
  | { status: 'saved' | 'saving' }
  /** `stopped` means saving cannot continue: a conflict, or access was lost. */
  | { status: 'failed' | 'stopped'; message: string }

const STOPPING: Record<number, string> = {
  401: 'You are signed out.',
  403: 'You can no longer edit this document.',
  404: 'You no longer have access to this document.',
  409: 'Someone else changed this document.',
}

function createSaver(id: string, initialVersion: number, onState: (state: SaveState) => void) {
  let version = initialVersion
  let pending: unknown
  let timer: ReturnType<typeof setTimeout> | undefined
  let saving = false
  let stopped = false

  async function flush() {
    clearTimeout(timer)
    if (saving || stopped || pending === undefined) return
    const content = pending
    pending = undefined
    saving = true
    try {
      version = (await saveDocContent(id, content, version)).version
      saving = false
      if (pending === undefined) onState({ status: 'saved' })
      else await flush()
    } catch (error) {
      saving = false
      pending ??= content
      console.error(error)
      const status = error instanceof APIError ? error.status : 0
      stopped = status in STOPPING
      const reason = error instanceof APIError ? error.message : 'Something went wrong.'
      onState(
        stopped
          ? {
              status: 'stopped',
              message: `${STOPPING[status]} Your text is still here: copy what you need, then reload.`,
            }
          : { status: 'failed', message: `Not saved. ${reason}` },
      )
    }
  }

  return {
    change(content: unknown) {
      if (stopped) return
      pending = content
      onState({ status: 'saving' })
      clearTimeout(timer)
      timer = setTimeout(flush, DELAY_MS)
    },
    flush,
    hasUnsaved: () => saving || pending !== undefined,
  }
}

export function useSaveDoc(id: string, initialVersion: number) {
  const [state, setState] = useState<SaveState>({ status: 'saved' })
  const saver = useRef<ReturnType<typeof createSaver>>(null)
  saver.current ??= createSaver(id, initialVersion, setState)

  useEffect(() => {
    const current = saver.current!
    const warn = (event: BeforeUnloadEvent) => {
      if (current.hasUnsaved()) event.preventDefault()
    }
    window.addEventListener('beforeunload', warn)
    return () => {
      window.removeEventListener('beforeunload', warn)
      // Leaving for another page of the app: send what is waiting.
      void current.flush()
    }
  }, [])

  return { state, change: saver.current.change, retry: saver.current.flush }
}
