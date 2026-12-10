import { describe, expect, it } from 'vitest'
import {
  applyPatches,
  autoBucket,
  moveInList,
  priorityGroups,
  reorderRanks,
  reorderSlot,
  resetGroupOrder,
  sortPriorityGroup,
} from '../sorting'
import { makeCal, task, TODAY } from './fixtures'

const cal = makeCal()
const ids = (list: { id: string }[]) => list.map((t) => t.id)

describe('§5.3 priority view', () => {
  it('groups active tasks urgent → moderate → low with counts, follow-ups and undated included', () => {
    const tasks = [
      task({ id: 'low', priority: 'low' }),
      task({ id: 'urg', priority: 'urgent', status: 'follow', plannedDate: '2026-12-20' }),
      task({ id: 'mod', priority: 'moderate' }),
      task({ id: 'done', priority: 'urgent', status: 'done' }),
      task({ id: 'trash', priority: 'urgent', deletedAt: 'x' }),
    ]
    const groups = priorityGroups(tasks, TODAY, cal)
    expect(groups.map((g) => [g.priority, g.count])).toEqual([
      ['urgent', 1],
      ['moderate', 1],
      ['low', 1],
    ])
    expect(groups[0]?.tasks[0]?.id).toBe('urg')
    expect(groups[0]?.manual).toBe(false)
  })

  it('§5.3 full automatic order: due past, planned past, nearest deadlines, other dated, undated', () => {
    const tasks = [
      task({ id: 'undated', createdAt: '2026-11-01T00:00:00Z' }),
      task({ id: 'dated-far', plannedDate: '2027-01-20' }),
      task({ id: 'due-far', dueDate: '2027-01-05' }),
      task({ id: 'dated-near', plannedDate: '2026-12-15' }),
      task({ id: 'due-soon-2', dueDate: '2026-12-14' }),
      task({ id: 'due-today', dueDate: TODAY, plannedDate: '2026-12-20' }),
      task({ id: 'planned-past-2', plannedDate: '2026-12-08' }),
      task({ id: 'planned-past-1', plannedDate: '2026-12-02' }),
      task({ id: 'due-past-2', dueDate: '2026-12-09' }),
      task({ id: 'due-past-1', dueDate: '2026-12-03', plannedDate: '2026-12-01' }),
    ]
    expect(ids(sortPriorityGroup(tasks, TODAY, cal))).toEqual([
      'due-past-1',
      'due-past-2',
      'planned-past-1',
      'planned-past-2',
      'due-today',
      'due-soon-2',
      'dated-near',
      'due-far',
      'dated-far',
      'undated',
    ])
    expect(autoBucket(tasks[0]!, TODAY, cal)).toBe(4)
  })

  it('breaks ties by creation time then id', () => {
    const a = task({ id: 'a', plannedDate: '2026-12-20', createdAt: '2026-12-02T00:00:00Z' })
    const b = task({ id: 'b', plannedDate: '2026-12-20', createdAt: '2026-12-01T00:00:00Z' })
    const c = task({ id: 'c', plannedDate: '2026-12-20', createdAt: '2026-12-01T00:00:00Z' })
    expect(ids(sortPriorityGroup([a, c, b], TODAY, cal))).toEqual(['b', 'c', 'a'])
  })

  it('§5.3 manual order: ranked tasks first by rank, then unranked in automatic order; reset goes back', () => {
    const group = sortPriorityGroup(
      [
        task({ id: 'x', dueDate: '2026-12-01' }),
        task({ id: 'y', plannedDate: '2026-12-20' }),
        task({ id: 'z' }),
      ],
      TODAY,
      cal,
    )
    expect(ids(group)).toEqual(['x', 'y', 'z'])
    const patches = reorderRanks(group, 'z', 0)
    expect(patches).toEqual([
      { id: 'z', priorityRank: 0 },
      { id: 'x', priorityRank: 1 },
      { id: 'y', priorityRank: 2 },
    ])
    const ranked = applyPatches(group, patches)
    expect(ids(sortPriorityGroup(ranked, TODAY, cal))).toEqual(['z', 'x', 'y'])
    const withNew = [...ranked, task({ id: 'new', dueDate: '2026-11-01' })]
    expect(ids(sortPriorityGroup(withNew, TODAY, cal))).toEqual(['z', 'x', 'y', 'new'])
    expect(priorityGroups(withNew, TODAY, cal)[1]?.manual).toBe(true)
    const reset = applyPatches(withNew, resetGroupOrder(withNew))
    expect(ids(sortPriorityGroup(reset, TODAY, cal))).toEqual(['new', 'x', 'y', 'z'])
    expect(resetGroupOrder(reset)).toEqual([])
  })

  it('§5.3 reordering never changes date or priority, and only changed ranks are returned', () => {
    const group = [
      task({ id: 'a', priorityRank: 0 }),
      task({ id: 'b', priorityRank: 1 }),
      task({ id: 'c', priorityRank: 2 }),
    ]
    expect(reorderRanks(group, 'c', 1)).toEqual([
      { id: 'c', priorityRank: 1 },
      { id: 'b', priorityRank: 2 },
    ])
    const patched = applyPatches(group, reorderRanks(group, 'a', 99))
    expect(patched.map((t) => [t.plannedDate, t.priority])).toEqual([
      [null, 'moderate'],
      [null, 'moderate'],
      [null, 'moderate'],
    ])
    expect(reorderRanks(group, 'missing', 0)).toEqual([])
  })

  it('§7.2 manual order inside a half-day uses slotRank', () => {
    const slot = [
      task({ id: 'a', slotRank: 0 }),
      task({ id: 'b', slotRank: 1 }),
      task({ id: 'c', slotRank: 1765000000000 }),
    ]
    expect(reorderSlot(slot, 'c', 0)).toEqual([
      { id: 'c', slotRank: 0 },
      { id: 'a', slotRank: 1 },
      { id: 'b', slotRank: 2 },
    ])
    expect(ids(moveInList(slot, 'a', -5))).toEqual(['a', 'b', 'c'])
  })
})
