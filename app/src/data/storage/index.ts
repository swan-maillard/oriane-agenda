import { desktopStorage } from './electron'
import { keyedStorage, memoryStore } from './keyed'
import type { Storage } from './types'

export type { BackupInfo, Storage } from './types'
export { DATA_KEY } from './keyed'

let current: Storage | null = null

/** Electron when its bridge is there, else the browser's `localStorage` (dev, e2e). */
export function getStorage(): Storage {
  current ??= window.agendaDesktop
    ? desktopStorage(window.agendaDesktop)
    : keyedStorage('browser', window.localStorage, 'Stockage du navigateur')
  return current
}

/** Tests plug a storage in; `null` picks again on the next call. */
export function setStorage(storage: Storage | null): void {
  current = storage
}

export type MemoryStorage = Storage & { map: Map<string, string> }

export function memoryStorage(now?: () => Date): MemoryStorage {
  const store = memoryStore()
  return { ...keyedStorage('memory', store, 'Mémoire', now), map: store.map }
}
