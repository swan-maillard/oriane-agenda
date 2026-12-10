import type { Task } from '@oriane/domain'
import { describe, expect, it } from 'vitest'
import { navBadges } from '../navigation'

const task = (over: Partial<Task>): Task => ({
  id: 't',
  title: 'Tâche',
  status: 'follow',
  priority: 'moderate',
  categoryId: null,
  plannedDate: null,
  slot: 'none',
  dueDate: null,
  description: '',
  subtasks: [],
  recurrenceId: null,
  occurrenceDate: null,
  slotRank: 0,
  priorityRank: null,
  createdAt: '2026-12-01T08:00:00Z',
  completedAt: null,
  deletedAt: null,
  updatedAt: '2026-12-01T08:00:00Z',
  ...over,
})

describe('navBadges', () => {
  it('compte tous les suivis actifs et dit combien sont en retard', () => {
    const badges = navBadges(
      [
        task({ plannedDate: '2026-12-03' }),
        task({ plannedDate: '2026-12-16' }),
        task({ plannedDate: '2026-12-03', status: 'todo' }),
        task({ plannedDate: '2026-12-02', deletedAt: '2026-12-05T08:00:00Z' }),
      ],
      '2026-12-10',
    )
    expect(badges).toEqual({
      suivis: { count: 2, label: '2 suivis, dont 1 en retard', late: true },
    })
  })

  it('compte les suivis sans retard, sans les marquer', () => {
    expect(navBadges([task({ plannedDate: '2026-12-16' })], '2026-12-10')).toEqual({
      suivis: { count: 1, label: '1 suivi', late: false },
    })
  })

  it('ne montre rien sans suivi', () => {
    expect(navBadges([task({ status: 'todo' })], '2026-12-10')).toEqual({})
  })
})
