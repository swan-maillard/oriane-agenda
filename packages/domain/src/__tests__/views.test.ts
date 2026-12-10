import { describe, expect, it } from 'vitest'
import { taskColorKey } from '../colors'
import {
  buildDay,
  buildVertical,
  buildWeek,
  byCategory,
  doneList,
  followUps,
  monthGrid,
  unplanned,
} from '../views'
import { categories, leave, makeCal, task, TODAY } from './fixtures'

const cal = makeCal()
const ids = (list: { id: string }[]) => list.map((t) => t.id)

describe('§7.2 week grid', () => {
  it('shows workdays always and a weekend day only when it holds tasks', () => {
    const week = buildWeek([task({ plannedDate: '2026-12-12' })], '2026-12-09', TODAY, cal)
    expect(week.map((d) => d.date)).toEqual([
      '2026-12-07',
      '2026-12-08',
      '2026-12-09',
      '2026-12-10',
      '2026-12-11',
      '2026-12-12',
    ])
    expect(week.at(-1)?.info.kind).toBe('weekend')
    expect(week.find((d) => d.isToday)?.date).toBe(TODAY)
  })

  it('flags a holiday as a non-working column only when it holds tasks', () => {
    const week = buildWeek([], '2026-12-21', TODAY, makeCal([leave('2026-12-24', '2026-12-24')]))
    expect(week.map((d) => d.date)).toEqual(['2026-12-21', '2026-12-22', '2026-12-23'])
  })

  it('orders each half-day by slotRank then creation, and keeps unlimited tasks', () => {
    const many = Array.from({ length: 10 }, (_, i) =>
      task({ plannedDate: '2026-12-07', slot: 'morning', slotRank: 10 - i }),
    )
    const week = buildWeek(many, '2026-12-07', '2026-12-07', cal)
    const monday = week[0]!
    expect(monday.slots.morning).toHaveLength(10)
    expect(monday.slots.morning[0]?.task.slotRank).toBe(1)
    expect(monday.count).toBe(10)
  })

  it('§6.4 carries a late task onto today, apart from its slots, once, with its origin date', () => {
    const late = task({ id: 'late', plannedDate: '2026-12-08', slot: 'afternoon', dueDate: TODAY })
    const week = buildWeek([late], '2026-12-07', TODAY, cal)
    const all = week.flatMap((d) => [
      ...d.late,
      ...d.slots.morning,
      ...d.slots.afternoon,
      ...d.slots.none,
    ])
    expect(all).toHaveLength(1)
    const today = week.find((d) => d.date === TODAY)!
    expect(today.slots.afternoon).toHaveLength(0)
    expect(today.count).toBe(1)
    expect(today.late[0]).toMatchObject({
      carried: true,
      originDate: '2026-12-08',
      due: 'today',
    })
  })

  it('§7.10 lists tasks done that day, newest first, outside the slots', () => {
    const a = task({
      id: 'a',
      status: 'done',
      plannedDate: TODAY,
      completedAt: '2026-12-10T08:00:00Z',
    })
    const b = task({ id: 'b', status: 'done', completedAt: '2026-12-10T10:00:00Z' })
    const c = task({ id: 'c', status: 'done', completedAt: '2026-12-10T10:30:00Z', deletedAt: 'x' })
    const today = buildWeek([a, b, c], TODAY, TODAY, cal).find((d) => d.isToday)!
    expect(ids(today.doneOn)).toEqual(['b', 'a'])
    expect(today.count).toBe(0)
  })
})

describe('§7.3 day view and §7.4 vertical view', () => {
  it('splits a day into slots, late tasks to pick up and follow-ups, each task once', () => {
    const tasks = [
      task({ id: 'm', plannedDate: TODAY, slot: 'morning' }),
      task({ id: 'f', plannedDate: TODAY, slot: 'afternoon', status: 'follow' }),
      task({ id: 'f2', plannedDate: TODAY, slot: 'morning', status: 'follow' }),
      task({ id: 'l1', plannedDate: '2026-12-08' }),
      task({ id: 'l2', plannedDate: '2026-12-02', status: 'follow' }),
    ]
    const day = buildDay(tasks, TODAY, TODAY, cal)
    expect(ids(day.slots.morning.map((p) => p.task))).toEqual(['m'])
    expect(ids(day.followUps.map((p) => p.task))).toEqual(['f2', 'f'])
    expect(ids(day.late.map((p) => p.task))).toEqual(['l2', 'l1'])
    expect(day.count).toBe(5)
  })

  it('shows the next days one under the other', () => {
    const days = buildVertical([task({ plannedDate: '2026-12-13' })], TODAY, 5, TODAY, cal)
    expect(days.map((d) => d.date)).toEqual([
      '2026-12-10',
      '2026-12-11',
      '2026-12-13',
      '2026-12-14',
    ])
  })
})

describe('§7.5 to §7.10 lists', () => {
  it('§7.5 « À planifier » holds active to-do tasks without a date', () => {
    const tasks = [
      task({ id: 'b', createdAt: '2026-12-02T00:00:00Z' }),
      task({ id: 'a', createdAt: '2026-12-01T00:00:00Z' }),
      task({ id: 'dated', plannedDate: TODAY }),
      task({ id: 'done', status: 'done' }),
    ]
    expect(ids(unplanned(tasks))).toEqual(['a', 'b'])
  })

  it('§7.7 follow-ups are late, this week or upcoming, in chronological order', () => {
    const tasks = [
      task({ id: 'next', status: 'follow', plannedDate: '2026-12-14' }),
      task({ id: 'fri-am', status: 'follow', plannedDate: '2026-12-11', slot: 'morning' }),
      task({ id: 'fri-none', status: 'follow', plannedDate: '2026-12-11' }),
      task({ id: 'sun', status: 'follow', plannedDate: '2026-12-13' }),
      task({ id: 'late', status: 'follow', plannedDate: '2026-12-01' }),
      task({ id: 'todo', plannedDate: '2026-12-11' }),
    ]
    const g = followUps(tasks, TODAY)
    expect(ids(g.late)).toEqual(['late'])
    expect(ids(g.thisWeek)).toEqual(['fri-am', 'fri-none', 'sun'])
    expect(ids(g.upcoming)).toEqual(['next'])
  })

  it('§7.8 groups active tasks by category in the user order, with « Sans catégorie »', () => {
    const tasks = [
      task({ id: 'e', categoryId: 'cat-exam' }),
      task({ id: 's', categoryId: 'cat-stage' }),
      task({ id: 'n' }),
      task({ id: 'gone', categoryId: 'deleted-cat' }),
      task({ id: 'd', categoryId: 'cat-exam', status: 'done' }),
    ]
    const groups = byCategory(tasks, categories)
    expect(groups.map((g) => [g.category?.name ?? null, g.count])).toEqual([
      ['Stages et conventions', 1],
      ['Examens et notes', 1],
      [null, 2],
    ])
  })

  it('§7.10 done tasks by completion time, newest first, within a Paris date range', () => {
    const tasks = [
      task({ id: 'old', status: 'done', completedAt: '2026-12-01T10:00:00Z' }),
      task({ id: 'late-night', status: 'done', completedAt: '2026-12-09T23:30:00Z' }),
      task({ id: 'new', status: 'done', completedAt: '2026-12-10T09:00:00Z' }),
      task({ id: 'active' }),
    ]
    expect(ids(doneList(tasks))).toEqual(['new', 'late-night', 'old'])
    expect(ids(doneList(tasks, { from: TODAY, to: TODAY }))).toEqual(['new', 'late-night'])
    expect(ids(doneList(tasks, { to: '2026-12-05' }))).toEqual(['old'])
  })
})

describe('§7.9 month grid', () => {
  it('builds 6 × 7 cells from the Monday before the 1st, with day kinds, counts and up to 3 dots', () => {
    const tasks = [
      task({ plannedDate: '2026-12-15', categoryId: 'cat-exam', priority: 'urgent' }),
      task({ plannedDate: '2026-12-15', categoryId: 'cat-stage', status: 'follow' }),
      task({ plannedDate: '2026-12-15' }),
      task({ plannedDate: '2026-12-15', categoryId: 'cat-exam' }),
      task({ plannedDate: '2026-12-15', categoryId: 'x' }),
      task({ status: 'done', completedAt: '2026-12-15T10:00:00Z', priority: 'low' }),
    ]
    const grid = monthGrid('2026-12-10', tasks, TODAY, cal, { mode: 'category', categories })
    expect(grid).toHaveLength(6)
    expect(grid.every((r) => r.length === 7)).toBe(true)
    expect(grid[0]?.[0]?.date).toBe('2026-11-30')
    expect(grid[0]?.[0]?.inMonth).toBe(false)
    const cell = grid.flat().find((c) => c.date === '2026-12-15')!
    expect(cell.counts).toEqual({
      total: 6,
      todo: 4,
      follow: 1,
      done: 1,
      urgent: 1,
      moderate: 4,
      low: 1,
    })
    expect(cell.dots).toEqual(['lilas', 'vert-pomme', 'neutre'])
    expect(grid.flat().find((c) => c.date === '2026-12-25')?.info.kind).toBe('holiday')
    expect(grid.flat().find((c) => c.date === TODAY)?.isToday).toBe(true)
    expect(monthGrid('2026-12-01', [], TODAY, cal)[0]?.[0]?.counts.total).toBe(0)
  })
})

describe('§11.3 colour modes', () => {
  it('colours by category, priority or status without changing the task', () => {
    const t = task({ categoryId: 'cat-exam', priority: 'urgent', status: 'follow' })
    expect(taskColorKey(t, 'category', categories)).toBe('lilas')
    expect(taskColorKey(task(), 'category', categories)).toBe('neutre')
    expect(taskColorKey(t, 'priority', categories)).toBe('rose-bonbon')
    expect(taskColorKey(task({ priority: 'moderate' }), 'priority', categories)).toBe(
      'jaune-vanille',
    )
    expect(taskColorKey(task({ priority: 'low' }), 'priority', categories)).toBe('vert-menthe')
    expect(taskColorKey(t, 'status', categories)).toBe('lilas')
    expect(taskColorKey(task(), 'status', categories)).toBe('bleu-ciel')
    expect(taskColorKey(task({ status: 'done' }), 'status', categories)).toBe('vert-menthe')
    expect(t.priority).toBe('urgent')
  })
})
