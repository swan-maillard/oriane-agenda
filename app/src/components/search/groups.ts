import type { Task } from '@oriane/domain'

export type GroupKey = 'todo' | 'follow' | 'done' | 'trash'

export interface ResultGroup {
  key: GroupKey
  title: string
  tasks: Task[]
}

const TITLES: Record<GroupKey, string> = {
  todo: 'À faire',
  follow: 'Suivi',
  done: 'Terminées',
  trash: 'Corbeille',
}

/** Results by status, the deleted ones apart; empty groups are left out, API order is kept. */
export function groupResults(tasks: readonly Task[]): ResultGroup[] {
  const groups: ResultGroup[] = (Object.keys(TITLES) as GroupKey[]).map((key) => ({
    key,
    title: TITLES[key],
    tasks: [],
  }))
  for (const task of tasks) {
    const key: GroupKey = task.deletedAt !== null ? 'trash' : task.status
    groups.find((g) => g.key === key)?.tasks.push(task)
  }
  return groups.filter((g) => g.tasks.length > 0)
}
