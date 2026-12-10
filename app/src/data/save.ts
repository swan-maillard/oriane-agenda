import { useDataStore } from '@/stores/data'
import { serializeFile } from './file'
import { getStorage } from './storage'

export const SAVE_DELAY_MS = 300
export const SAVE_RETRY_MS = 10_000
export const SAVE_FAILED = "Enregistrement impossible. L'agenda réessaie tout seul."

let timer: ReturnType<typeof setTimeout> | undefined
let dirty = false
let writing: Promise<void> | null = null

/** Writes the file 300 ms after the last change. */
export function scheduleSave(delay = SAVE_DELAY_MS): void {
  dirty = true
  clearTimeout(timer)
  timer = setTimeout(() => void flushSave(), delay)
}

/**
 * Writes now what is waiting (closing, hiding the window, lock). The snapshot is taken before
 * the first `await`, so a synchronous storage (`localStorage`) is written within the call.
 */
export function flushSave(): Promise<void> {
  clearTimeout(timer)
  timer = undefined
  const data = useDataStore()
  if (!dirty || data.status !== 'ready') return writing ?? Promise.resolve()
  dirty = false
  const now = new Date()
  const json = serializeFile(data.toFile(now))
  const write = async (): Promise<void> => {
    try {
      await getStorage().write(json)
      data.lastSavedAt = now.toISOString()
      data.saveError = null
    } catch {
      data.saveError = SAVE_FAILED
      if (!dirty) scheduleSave(SAVE_RETRY_MS)
    }
  }
  // One write at a time, in order: an older snapshot never lands after a newer one.
  const next: Promise<void> = (writing ? writing.then(write) : write()).finally(() => {
    if (writing === next) writing = null
  })
  writing = next
  return next
}

/** Tests: forget what is scheduled. */
export function resetSave(): void {
  clearTimeout(timer)
  timer = undefined
  dirty = false
  writing = null
}

/** Flushes when the window hides or closes, and before the desktop app quits. */
export function installSaveFlush(): () => void {
  const onHide = (): void => {
    if (document.visibilityState === 'hidden') void flushSave()
  }
  const onPageHide = (): void => void flushSave()
  document.addEventListener('visibilitychange', onHide)
  window.addEventListener('pagehide', onPageHide)
  getStorage().onBeforeQuit(flushSave)
  return () => {
    document.removeEventListener('visibilitychange', onHide)
    window.removeEventListener('pagehide', onPageHide)
  }
}
