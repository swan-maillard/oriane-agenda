import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it } from 'vitest'
import type { Task } from '@oriane/domain'
import { shellStatus } from '@/components/shell/useShellPrefs'
import { useFiltersStore } from '../filters'

const task = (id: string, over: Partial<Task>): Task =>
  ({
    id,
    title: id,
    status: 'todo',
    priority: 'moderate',
    categoryId: null,
    plannedDate: null,
    dueDate: null,
    description: '',
    subtasks: [],
    completedAt: null,
    deletedAt: null,
    ...over,
  }) as Task

describe('filters store', () => {
  beforeEach(() => setActivePinia(createPinia()))

  it('ne filtre rien au départ, sauf la corbeille', () => {
    const store = useFiltersStore()
    const tasks = [task('a', {}), task('b', { deletedAt: '2026-12-01T08:00:00Z' })]
    expect(store.active).toBe(false)
    expect(store.apply(tasks).map((t) => t.id)).toEqual(['a'])
  })

  it('combine statut et priorité et compte les critères', () => {
    const store = useFiltersStore()
    store.toggle('status', 'follow', true)
    store.toggle('priority', 'urgent', true)
    expect(store.count).toBe(2)
    const tasks = [
      task('a', { status: 'follow', priority: 'urgent' }),
      task('b', { status: 'follow' }),
      task('c', { priority: 'urgent' }),
    ]
    expect(store.apply(tasks).map((t) => t.id)).toEqual(['a'])
  })

  it('retire une valeur décochée sans toucher aux autres', () => {
    const store = useFiltersStore()
    store.toggle('status', 'todo', true)
    store.toggle('status', 'follow', true)
    store.toggle('status', 'todo', false)
    expect(store.filters.status).toEqual(['follow'])
  })

  it('allume le point du bouton Filtres et s’efface d’un geste', async () => {
    const store = useFiltersStore()
    store.filters = { ...store.filters, overdue: true }
    await Promise.resolve()
    expect(shellStatus.filtersActive).toBe(true)
    store.reset()
    await Promise.resolve()
    expect(store.active).toBe(false)
    expect(shellStatus.filtersActive).toBe(false)
  })
})
