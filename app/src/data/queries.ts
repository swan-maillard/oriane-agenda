import { dateOfInstant, emptyFilters, matchesFilters } from '@oriane/domain'
import type { Task, TaskEvent, TaskFilters } from '@oriane/domain'
import { useDataStore } from '@/stores/data'
import { createBackup, importBackup, listBackups, restoreBackup } from './backups'
import { afterReplace } from './session'
import { getStorage, type BackupInfo as Backup } from './storage'

/** Reads over the data in memory: search with history, task history, events of a period. */

export type { Backup }
export type { BackupStatus } from '@/stores/data'

export interface SearchPage {
  items: Task[]
  total: number
}

export interface SearchOptions {
  /** Day used by `overdue`; today in Paris by default. */
  today?: string
  limit?: number
  offset?: number
  /** `0` (default) outside the trash, `1` in the trash only, `all` both. */
  deleted?: '0' | '1' | 'all'
}

const byUpdatedDesc = (a: Task, b: Task): number => b.updatedAt.localeCompare(a.updatedAt)

/** Title, description, subtasks, comments and history, accents and case ignored. */
export function searchTasks(
  filters: Partial<TaskFilters>,
  opts: SearchOptions = {},
): Promise<SearchPage> {
  const data = useDataStore()
  const f = { ...emptyFilters(), ...filters }
  const ctx = {
    today: opts.today ?? data.ctx().today,
    categories: data.categories,
    events: f.text.trim() ? data.events : [],
  }
  const deleted = opts.deleted ?? '0'
  const all = data.tasks
    .filter((t) => deleted === 'all' || (t.deletedAt !== null) === (deleted === '1'))
    .filter((t) => matchesFilters(t, f, ctx))
    .sort(byUpdatedDesc)
  const offset = opts.offset ?? 0
  const items = all.slice(offset, opts.limit === undefined ? undefined : offset + opts.limit)
  return Promise.resolve({ items, total: all.length })
}

const byAt = (a: TaskEvent, b: TaskEvent): number => a.at.localeCompare(b.at)

export function taskEvents(taskId: string): Promise<TaskEvent[]> {
  return Promise.resolve(
    useDataStore()
      .events.filter((e) => e.taskId === taskId)
      .sort(byAt),
  )
}

/** Events from `from` to `to` (dates `YYYY-MM-DD`, Paris), for the weekly review. */
export function eventsBetween(from: string, to: string): Promise<TaskEvent[]> {
  return Promise.resolve(
    useDataStore()
      .events.filter((e) => {
        const day = dateOfInstant(e.at)
        return day >= from && day <= to
      })
      .sort(byAt),
  )
}

export const backups = {
  /** Newest first. */
  list: (): Promise<Backup[]> => listBackups(),
  /** « Sauvegarder maintenant ». */
  create: (): Promise<Backup> => createBackup(),
  /** Safety copy of the current data first, then the chosen copy replaces it. */
  restore: (name: string): Promise<void> => restoreBackup(name).then(afterReplace),
  /** A file chosen in the system dialog; `false` when cancelled. */
  import: async (): Promise<boolean> => {
    const done = await importBackup()
    if (done) afterReplace()
    return done
  },
  folder: (): Promise<string> => getStorage().backupFolder(),
  openFolder: (): Promise<void> => getStorage().openBackupFolder(),
  /** Native dialog; the shell remembers the folder (`config.json`), the file never names it. */
  chooseFolder: (): Promise<string | null> => getStorage().chooseBackupFolder(),
}
