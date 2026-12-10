import { expiredTrash, materializeDue, todayIn, type ISODate } from '@oriane/domain'
import { useDataStore } from '@/stores/data'
import { dailyBackup } from './backups'
import { dispatch } from './commands'

/** Creates the occurrences of recurring tasks that are due; ids are fixed, so it is idempotent. */
export function materializeOnOpen(): void {
  const data = useDataStore()
  const ctx = data.ctx()
  // Trashed tasks included: a deleted occurrence must not come back.
  const due = materializeDue(data.recurrences, data.tasks, ctx.today, data.calendar, ctx)
  for (const { task, events } of due) dispatch('task.upsert', { task, events })
}

/** Removes the tasks trashed more than 30 days ago. */
export function purgeExpiredTrash(now = new Date()): void {
  const data = useDataStore()
  for (const id of expiredTrash(data.tasks, now)) dispatch('task.purge', { id })
}

let opening: Promise<void> | null = null
let openedOn: ISODate | null = null
let dayTimer: ReturnType<typeof setInterval> | undefined

/** §9.15 the app may stay open overnight: on a new Paris day, the start steps run again. */
export function refreshIfNewDay(now = new Date()): boolean {
  const today = todayIn(now)
  if (openedOn === null || today === openedOn || useDataStore().status !== 'ready') return false
  openedOn = today
  purgeExpiredTrash(now)
  materializeOnOpen()
  return true
}

/**
 * At start, once: reads the file, purges the old trash, creates the due occurrences, then makes
 * the copy of the day in the background. An unreadable file is left as it is.
 */
export function openData(): Promise<void> {
  opening ??= (async () => {
    const data = useDataStore()
    await data.load()
    if (data.status !== 'ready') return
    purgeExpiredTrash()
    materializeOnOpen()
    openedOn = todayIn(new Date())
    clearInterval(dayTimer)
    dayTimer = setInterval(() => refreshIfNewDay() && void dailyBackup(), 60_000)
    void dailyBackup()
  })()
  return opening
}

/** After a recovery (restore, start empty): the start steps again, on the new data. */
export function afterReplace(): void {
  purgeExpiredTrash()
  materializeOnOpen()
}

/** Tests: open again from the storage. */
export function resetOpening(): void {
  opening = null
  openedOn = null
  clearInterval(dayTimer)
}
