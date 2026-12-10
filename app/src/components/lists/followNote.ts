import { dateOfInstant, formatDayMonth, type Task, type TaskEvent, type Uuid } from '@oriane/domain'

const LOGGED: Record<string, string> = { reminder_done: 'Relancé', check_done: 'Vérifié' }

/**
 * The muted line under a follow-up: its last relance or check (« Relancé le 3 déc. »), the latest
 * comment on the follow-up. Lateness is on the card itself. Empty when none apply.
 */
export function followNote(task: Task, events: readonly TaskEvent[]): string {
  const mine = events.filter((e) => e.taskId === task.id && !e.undone)
  const lastLog = latest(mine.filter((e) => e.type in LOGGED))
  const lastComment = latest(
    mine.filter(
      (e) => e.comment && (e.type in LOGGED || e.type === 'comment' || e.type === 'follow_started'),
    ),
  )
  const parts: string[] = []
  if (lastLog) parts.push(`${LOGGED[lastLog.type]} le ${formatDayMonth(dateOfInstant(lastLog.at))}`)
  if (lastComment?.comment) parts.push(lastComment.comment.trim())
  return parts.join(' · ')
}

/** One pass over the history for a whole page: the note of each follow-up that has one. */
export function followNotes(
  tasks: readonly Task[],
  events: readonly TaskEvent[],
): Map<Uuid, string> {
  const ids = new Set(tasks.map((t) => t.id))
  const byTask = new Map<Uuid, TaskEvent[]>()
  for (const e of events) {
    if (!ids.has(e.taskId)) continue
    byTask.set(e.taskId, [...(byTask.get(e.taskId) ?? []), e])
  }
  const notes = new Map<Uuid, string>()
  for (const t of tasks) {
    const note = followNote(t, byTask.get(t.id) ?? [])
    if (note) notes.set(t.id, note)
  }
  return notes
}

function latest(events: readonly TaskEvent[]): TaskEvent | undefined {
  return events.reduce<TaskEvent | undefined>((a, e) => (!a || e.at > a.at ? e : a), undefined)
}
