import type { BackupInfo, Storage } from './types'

/** The part of `localStorage` the adapter needs; a Map does it in the tests. */
export interface KeyValue {
  getItem(key: string): string | null
  setItem(key: string, value: string): void
  removeItem(key: string): void
}

export const DATA_KEY = 'agenda.data'
const INDEX_KEY = 'agenda.backups'
const backupKey = (name: string): string => `agenda.backup.${name}`
const newestFirst = (a: BackupInfo, b: BackupInfo): number => b.savedAt.localeCompare(a.savedAt)

/** `settings.backup.keep` of the data file, read the way the desktop shell reads it. */
export function keepOf(json: string | null): number {
  try {
    const keep = (JSON.parse(json ?? '') as { settings?: { backup?: { keep?: unknown } } }).settings
      ?.backup?.keep
    return typeof keep === 'number' && keep > 0 ? keep : 14
  } catch {
    return 14
  }
}

/** Same behaviour as the desktop shell, over string keys (`localStorage` or memory). */
export function keyedStorage(
  kind: 'browser' | 'memory',
  store: KeyValue,
  folder: string,
  now: () => Date = () => new Date(),
): Storage {
  const index = (): BackupInfo[] => {
    try {
      return JSON.parse(store.getItem(INDEX_KEY) ?? '[]') as BackupInfo[]
    } catch {
      return []
    }
  }
  return {
    kind,
    read: () => Promise.resolve(store.getItem(DATA_KEY)),
    write(json) {
      store.setItem(DATA_KEY, json)
      return Promise.resolve()
    },
    listBackups: () => Promise.resolve(index().sort(newestFirst)),
    writeBackup(name, json) {
      const info = { name, savedAt: now().toISOString(), size: json.length }
      const list = [info, ...index().filter((b) => b.name !== name)].sort(newestFirst)
      const keep = keepOf(store.getItem(DATA_KEY))
      for (const old of list.slice(keep)) store.removeItem(backupKey(old.name))
      store.setItem(backupKey(name), json)
      store.setItem(INDEX_KEY, JSON.stringify(list.slice(0, keep)))
      return Promise.resolve()
    },
    readBackup(name) {
      const json = store.getItem(backupKey(name))
      return json === null ? Promise.reject(new Error('not_found')) : Promise.resolve(json)
    },
    backupFolder: () => Promise.resolve(folder),
    chooseBackupFolder: () => Promise.resolve(null),
    openBackupFolder: () => Promise.resolve(),
    importFile: () => Promise.resolve(null),
    openExternal(url) {
      if (kind === 'browser' && /^https?:\/\//.test(url)) window.open(url, '_blank', 'noopener')
      return Promise.resolve()
    },
    onBeforeQuit: () => {},
  }
}

/** A Map behind the `localStorage` interface, for the unit tests. */
export function memoryStore(): KeyValue & { map: Map<string, string> } {
  const map = new Map<string, string>()
  return {
    map,
    getItem: (k) => map.get(k) ?? null,
    setItem: (k, v) => void map.set(k, v),
    removeItem: (k) => void map.delete(k),
  }
}
