import { describe, expect, it } from 'vitest'
import type { Task } from '@oriane/domain'
import { searchTasks } from '@/data/queries'
import { groupResults } from '../groups'

const task = (id: string, over: Partial<Task>): Task =>
  ({ id, status: 'todo', deletedAt: null, ...over }) as Task

describe('groupResults', () => {
  it('classe par statut, la corbeille à part, sans groupe vide', () => {
    const groups = groupResults([
      task('a', { status: 'done' }),
      task('b', {}),
      task('c', { status: 'done', deletedAt: '2026-12-01T10:00:00Z' }),
      task('d', {}),
    ])
    expect(groups.map((g) => [g.title, g.tasks.map((t) => t.id)])).toEqual([
      ['À faire', ['b', 'd']],
      ['Terminées', ['a']],
      ['Corbeille', ['c']],
    ])
  })

  it('ne rend rien pour aucun résultat', () => {
    expect(groupResults([])).toEqual([])
  })
})

describe('searchTasks', () => {
  it('est exposée pour la recherche globale', () => {
    expect(typeof searchTasks).toBe('function')
  })
})
