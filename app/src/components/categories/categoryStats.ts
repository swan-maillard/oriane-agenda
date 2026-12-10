import { PRIORITY_ORDER, plural, type Task, type Uuid } from '@oriane/domain'

/** Tasks that would lose this category: every task kept in the app, done ones included. */
export function categoryTaskCount(tasks: readonly Task[], categoryId: Uuid): number {
  return tasks.filter((t) => t.categoryId === categoryId && t.deletedAt === null).length
}

/** Wording of the delete confirmation: says how many tasks become uncategorised. */
export function deleteWarning(name: string, count: number): string {
  if (count === 0) return `Supprimer la catégorie « ${name} » ? Aucune tâche n'y est rangée.`
  const moved = plural(count, 'tâche passera', 'tâches passeront')
  return `Supprimer la catégorie « ${name} » ? ${moved} sans catégorie ; aucune n'est supprimée.`
}

export type CategorySort = 'date' | 'status' | 'priority'

export const SORT_OPTIONS: { value: CategorySort; label: string }[] = [
  { value: 'date', label: 'Date' },
  { value: 'status', label: 'Statut' },
  { value: 'priority', label: 'Priorité' },
]

const STATUS_ORDER = ['todo', 'follow', 'done']

function byDate(a: Task, b: Task): number {
  const da = a.plannedDate ?? a.dueDate ?? '9999-99-99'
  const db = b.plannedDate ?? b.dueDate ?? '9999-99-99'
  return da === db ? a.createdAt.localeCompare(b.createdAt) : da < db ? -1 : 1
}

/** §7.8: the tasks of one category by date, status or priority; ties fall back to the date. */
export function sortTasks(tasks: readonly Task[], by: CategorySort): Task[] {
  const rank: Record<CategorySort, (t: Task) => number> = {
    date: () => 0,
    status: (t) => STATUS_ORDER.indexOf(t.status),
    priority: (t) => PRIORITY_ORDER.indexOf(t.priority),
  }
  return [...tasks].sort((a, b) => rank[by](a) - rank[by](b) || byDate(a, b))
}

/** Stable key of a category group; « Sans catégorie » is `none`. */
export const groupKey = (g: { category: { id: Uuid } | null }): string => g.category?.id ?? 'none'

/** The tile to show: the one chosen if it still exists, else the first holding tasks. */
export function pickGroup<G extends { category: { id: Uuid } | null; count: number }>(
  groups: readonly G[],
  chosen: string | null,
): G | null {
  return (
    groups.find((g) => groupKey(g) === chosen) ??
    groups.find((g) => g.count > 0) ??
    groups[0] ??
    null
  )
}
