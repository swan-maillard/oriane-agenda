import { defaultSettings } from '@oriane/domain'
import type {
  Absence,
  Category,
  MessageTemplate,
  Recurrence,
  ResourceLink,
  Settings,
  Task,
  TaskEvent,
} from '@oriane/domain'

export const FILE_VERSION = 1

/** PIN and recovery code hashes, and the wait after too many wrong tries. */
export interface LockRecord {
  pinHash: string
  recoveryHash: string
  /** Base64, 16 bytes. */
  salt: string
  iterations: number
  failedAttempts: number
  blockedUntil: string | null
}

/** Everything the app keeps: `agenda.json`, and each backup copy. */
export interface AgendaFile {
  version: number
  savedAt: string
  tasks: Task[]
  events: TaskEvent[]
  categories: Category[]
  recurrences: Recurrence[]
  absences: Absence[]
  resources: ResourceLink[]
  templates: MessageTemplate[]
  settings: Settings
  lock: LockRecord | null
}

/** The file cannot be read: not JSON, not an agenda, or a newer version. */
export class UnreadableFileError extends Error {
  constructor(reason: string) {
    super(reason)
    this.name = 'UnreadableFileError'
  }
}

export function emptyFile(now = new Date()): AgendaFile {
  return {
    version: FILE_VERSION,
    savedAt: now.toISOString(),
    tasks: [],
    events: [],
    categories: [],
    recurrences: [],
    absences: [],
    resources: [],
    templates: [],
    settings: structuredClone(defaultSettings),
    lock: null,
  }
}

/** One function per old version, from `n` to `n + 1`; none yet. */
const MIGRATIONS: Record<number, (file: Record<string, unknown>) => Record<string, unknown>> = {}

const LISTS = [
  'tasks',
  'events',
  'categories',
  'recurrences',
  'absences',
  'resources',
  'templates',
] as const

function isLock(value: unknown): value is LockRecord {
  const l = value as Partial<LockRecord> | null
  return (
    typeof l?.pinHash === 'string' &&
    typeof l.recoveryHash === 'string' &&
    typeof l.salt === 'string' &&
    typeof l.iterations === 'number'
  )
}

/** Reads and checks a file; settings missing from an older file take their default. */
export function parseFile(raw: string): AgendaFile {
  let parsed: unknown
  try {
    parsed = JSON.parse(raw)
  } catch {
    throw new UnreadableFileError('not_json')
  }
  if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
    throw new UnreadableFileError('not_an_agenda')
  }
  let file = parsed as Record<string, unknown>
  if (typeof file.version !== 'number' || file.version < 1) {
    throw new UnreadableFileError('no_version')
  }
  if (file.version > FILE_VERSION) throw new UnreadableFileError('newer_version')
  for (let v = file.version; v < FILE_VERSION; v++) {
    const migrate = MIGRATIONS[v]
    if (!migrate) throw new UnreadableFileError('no_migration')
    file = { ...migrate(file), version: v + 1 }
  }
  for (const key of LISTS) {
    if (file[key] === undefined) file[key] = []
    if (!Array.isArray(file[key])) throw new UnreadableFileError(`bad_${key}`)
  }
  const settings = { ...((file.settings ?? {}) as Partial<Settings>) }
  if (typeof file.settings !== 'object' && file.settings !== undefined) {
    throw new UnreadableFileError('bad_settings')
  }
  // Older files may still hold the removed `holidayZone` setting: it is dropped here.
  delete (settings as { holidayZone?: unknown }).holidayZone
  const lock = (file.lock ?? null) as LockRecord | null
  if (lock !== null && !isLock(lock)) throw new UnreadableFileError('bad_lock')
  return {
    ...(file as unknown as AgendaFile),
    savedAt: typeof file.savedAt === 'string' ? file.savedAt : new Date(0).toISOString(),
    settings: {
      ...structuredClone(defaultSettings),
      ...settings,
      backup: { ...defaultSettings.backup, ...settings.backup },
    },
    lock: lock && {
      ...lock,
      failedAttempts: typeof lock.failedAttempts === 'number' ? lock.failedAttempts : 0,
      blockedUntil: typeof lock.blockedUntil === 'string' ? lock.blockedUntil : null,
    },
  }
}

export function serializeFile(file: AgendaFile): string {
  return JSON.stringify(file)
}
