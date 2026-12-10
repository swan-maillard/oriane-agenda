import type { Task } from '@oriane/domain'
import { describe, expect, it } from 'vitest'
import { categoryTaskCount, deleteWarning, groupKey, pickGroup, sortTasks } from '../categoryStats'

describe('pickGroup', () => {
  const groups = [
    { category: { id: 'a' }, count: 0 },
    { category: { id: 'b' }, count: 2 },
    { category: null, count: 1 },
  ]

  it('garde la case choisie tant qu’elle existe', () => {
    expect(pickGroup(groups, 'none')).toBe(groups[2])
  })

  it('montre sinon la première case qui contient des tâches', () => {
    expect(pickGroup(groups, null)).toBe(groups[1])
    expect(pickGroup(groups, 'disparue')).toBe(groups[1])
  })

  it('nomme « none » le groupe sans catégorie', () => {
    expect(groupKey({ category: null })).toBe('none')
    expect(pickGroup([], null)).toBeNull()
  })
})

const task = (over: Partial<Task>): Task =>
  ({
    id: 't',
    status: 'todo',
    priority: 'moderate',
    plannedDate: null,
    dueDate: null,
    categoryId: null,
    createdAt: '2026-12-01T08:00:00.000Z',
    deletedAt: null,
    ...over,
  }) as Task

describe('categoryTaskCount', () => {
  it('compte les tâches rangées, terminées comprises, corbeille exclue', () => {
    const tasks = [
      task({ id: 'a', categoryId: 'c1' }),
      task({ id: 'b', categoryId: 'c1', status: 'done' }),
      task({ id: 'c', categoryId: 'c1', deletedAt: '2026-12-02T00:00:00.000Z' }),
      task({ id: 'd', categoryId: 'c2' }),
    ]
    expect(categoryTaskCount(tasks, 'c1')).toBe(2)
    expect(categoryTaskCount(tasks, 'c3')).toBe(0)
  })
})

describe('deleteWarning', () => {
  it('dit combien de tâches passent sans catégorie', () => {
    expect(deleteWarning('Examens', 3)).toBe(
      "Supprimer la catégorie « Examens » ? 3 tâches passeront sans catégorie ; aucune n'est supprimée.",
    )
    expect(deleteWarning('Examens', 1)).toContain('1 tâche passera sans catégorie')
    expect(deleteWarning('Examens', 0)).toContain("Aucune tâche n'y est rangée")
  })
})

describe('sortTasks', () => {
  const list = [
    task({ id: 'late', plannedDate: '2026-12-20', priority: 'urgent', status: 'follow' }),
    task({ id: 'soon', plannedDate: '2026-12-11', priority: 'low' }),
    task({ id: 'none', priority: 'urgent' }),
  ]
  const ids = (by: 'date' | 'status' | 'priority') => sortTasks(list, by).map((t) => t.id)

  it('trie par date, sans date en dernier', () => {
    expect(ids('date')).toEqual(['soon', 'late', 'none'])
  })
  it('trie par statut puis date', () => {
    expect(ids('status')).toEqual(['soon', 'none', 'late'])
  })
  it('trie par priorité puis date', () => {
    expect(ids('priority')).toEqual(['late', 'none', 'soon'])
  })
})
