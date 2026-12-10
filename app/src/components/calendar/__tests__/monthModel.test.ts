import { describe, expect, it } from 'vitest'
import {
  createWorkCalendar,
  defaultSettings,
  virtualOccurrences,
  type Category,
  type Recurrence,
  type Task,
} from '@oriane/domain'
import { buildMonth, columnWidths, offPeriods, restColumns } from '../monthModel'

const TODAY = '2026-12-10'
const cal = createWorkCalendar({ ...defaultSettings }, [
  {
    id: 'a1',
    kind: 'leave',
    startDate: '2026-12-28',
    endDate: '2026-12-30',
    label: 'Congés',
    updatedAt: '2026-12-01T08:00:00.000Z',
  },
])
const categories: Category[] = [
  { id: 'c1', name: 'Examens', color: 'bleu-ciel', position: 0, updatedAt: '2026-12-01T08:00:00Z' },
]

let seq = 0
function task(over: Partial<Task> = {}): Task {
  seq += 1
  return {
    id: `t${seq}`,
    title: `Tâche ${seq}`,
    status: 'todo',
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
    createdAt: '2026-12-01T08:00:00.000Z',
    completedAt: null,
    deletedAt: null,
    updatedAt: '2026-12-01T08:00:00.000Z',
    ...over,
  }
}

const month = (tasks: Task[]) =>
  buildMonth('2026-12-10', tasks, TODAY, cal, { mode: 'category', categories })
const day = (grid: ReturnType<typeof month>, date: string) =>
  grid.flat().find((d) => d.date === date)

describe('buildMonth', () => {
  it('rend six semaines qui commencent un lundi, avec aujourd’hui marqué', () => {
    const grid = month([])
    expect(grid).toHaveLength(6)
    expect(grid[0]?.[0]?.date).toBe('2026-11-30')
    expect(grid[0]?.[0]?.inMonth).toBe(false)
    expect(
      grid
        .flat()
        .filter((d) => d.isToday)
        .map((d) => d.date),
    ).toEqual([TODAY])
  })

  it('distingue week-ends, jours fériés et congés', () => {
    const grid = month([])
    expect(day(grid, '2026-12-12')?.info.kind).toBe('weekend')
    expect(day(grid, '2026-12-25')?.info.kind).toBe('holiday')
    expect(day(grid, '2026-12-29')?.info.kind).toBe('leave')
  })

  it('lit un congé comme une seule plage, libellée une fois par semaine', () => {
    const long = createWorkCalendar({ ...defaultSettings }, [
      {
        id: 'a2',
        kind: 'leave',
        startDate: '2026-12-21',
        endDate: '2026-12-31',
        label: 'Congés de fin d’année',
        updatedAt: '2026-12-01T08:00:00.000Z',
      },
    ])
    const grid = buildMonth('2026-12-01', [], TODAY, long, {
      mode: 'category',
      categories,
    })
    expect(offPeriods(grid.flat())).toEqual([
      {
        kind: 'leave',
        label: 'Congés de fin d’année',
        startDate: '2026-12-21',
        endDate: '2026-12-31',
      },
    ])
    const starts = grid.flat().filter((d) => d.off?.start)
    expect(starts.map((d) => [d.date, d.off?.days])).toEqual([
      ['2026-12-21', 7],
      ['2026-12-28', 4],
    ])
    expect(day(grid, '2026-12-25')?.off).toMatchObject({ start: false, end: false })
    expect(day(grid, '2026-12-27')?.off?.end).toBe(true)
    expect(day(grid, '2026-12-18')?.off).toBeNull()
    expect(day(grid, '2027-01-01')?.off).toBeNull()
  })

  it('nomme un congé sans libellé et ne le relie pas à une absence voisine', () => {
    const two = createWorkCalendar({ ...defaultSettings }, [
      {
        id: 'x',
        kind: 'leave',
        startDate: '2026-12-14',
        endDate: '2026-12-15',
        label: '',
        updatedAt: '2026-12-01T08:00:00.000Z',
      },
      {
        id: 'y',
        kind: 'absence',
        startDate: '2026-12-16',
        endDate: '2026-12-16',
        label: 'Formation',
        updatedAt: '2026-12-01T08:00:00.000Z',
      },
    ])
    const grid = buildMonth('2026-12-01', [], TODAY, two, {
      mode: 'category',
      categories,
    })
    expect(offPeriods(grid.flat()).map((p) => [p.label, p.startDate, p.endDate])).toEqual([
      ['Congé', '2026-12-14', '2026-12-15'],
      ['Formation', '2026-12-16', '2026-12-16'],
    ])
    expect(day(grid, '2026-12-15')?.off).toMatchObject({ start: false, end: true, days: 1 })
  })

  it('place les tâches actives à leur date prévue, la plus urgente d’abord', () => {
    const grid = month([
      task({ id: 'b', title: 'B', plannedDate: '2026-12-14', priority: 'low' }),
      task({ id: 'a', title: 'A', plannedDate: '2026-12-14', priority: 'urgent' }),
      task({
        id: 'x',
        plannedDate: '2026-12-15',
        status: 'done',
        completedAt: '2026-12-15T10:00:00Z',
      }),
    ])
    expect(day(grid, '2026-12-14')?.chips.map((c) => c.id)).toEqual(['a', 'b'])
    expect(day(grid, '2026-12-15')?.chips).toEqual([])
  })

  it('ne place une tâche qu’à sa date prévue, avec la priorité et le suivi des cartes (D13)', () => {
    const grid = month([
      task({ id: 'due', plannedDate: '2026-12-14', dueDate: '2026-12-18', priority: 'urgent' }),
      task({ id: 'f', plannedDate: '2026-12-14', status: 'follow', priority: 'low' }),
      task({ id: 'nodate', dueDate: '2026-12-18' }),
      task({ id: 'done', status: 'done', completedAt: '2026-12-09T11:00:00Z' }),
    ])
    expect(day(grid, '2026-12-14')?.chips).toMatchObject([
      { id: 'due', priority: 'urgent', status: 'todo' },
      { id: 'f', priority: 'low', status: 'follow' },
    ])
    expect(day(grid, '2026-12-18')?.chips).toEqual([])
    expect(day(grid, '2026-12-09')?.chips).toEqual([])
  })

  it('ignore la corbeille et colore selon le mode', () => {
    const grid = month([
      task({ id: 'gone', plannedDate: '2026-12-16', deletedAt: '2026-12-02T08:00:00Z' }),
      task({ id: 'cat', plannedDate: '2026-12-16', categoryId: 'c1' }),
    ])
    const chips = day(grid, '2026-12-16')?.chips ?? []
    expect(chips.map((c) => [c.id, c.colorKey])).toEqual([['cat', 'bleu-ciel']])
  })

  it('montre les occurrences futures sans pouvoir les ouvrir', () => {
    const rule: Recurrence = {
      id: '6f1f0b0e-8d2c-4a53-9d0a-3f3a1b2c4d5e',
      template: {
        title: 'Point hebdo',
        description: '',
        priority: 'moderate',
        categoryId: null,
        slot: 'none',
        subtasks: [],
      },
      frequency: 'weekly',
      weekdays: [1],
      monthDay: null,
      startDate: '2026-12-07',
      endDate: null,
      nonWorkingRule: 'postpone',
      pausedFrom: null,
      pausedUntil: null,
      createdAt: '2026-12-01T08:00:00.000Z',
      updatedAt: '2026-12-01T08:00:00.000Z',
    }
    const virtual = virtualOccurrences([rule], [], '2026-11-30', '2027-01-10', TODAY, cal)
    const grid = month(virtual)
    const monday = day(grid, '2026-12-14')?.chips ?? []
    expect(monday).toHaveLength(1)
    expect(monday[0]?.virtual).toBe(true)
  })

  it('regroupe les occurrences reportées le même jour sans les fusionner', () => {
    const rule: Recurrence = {
      id: '6f1f0b0e-8d2c-4a53-9d0a-3f3a1b2c4d5e',
      template: {
        title: 'Tableau de suivi',
        description: '',
        priority: 'moderate',
        categoryId: null,
        slot: 'morning',
        subtasks: [],
      },
      frequency: 'weekly',
      weekdays: [1],
      monthDay: null,
      startDate: '2026-11-30',
      endDate: null,
      nonWorkingRule: 'postpone',
      pausedFrom: null,
      pausedUntil: null,
      createdAt: '2026-12-01T08:00:00.000Z',
      updatedAt: '2026-12-01T08:00:00.000Z',
    }
    const leave = createWorkCalendar({ ...defaultSettings }, [
      {
        id: 'a2',
        kind: 'leave',
        startDate: '2026-12-21',
        endDate: '2026-12-31',
        label: 'Congés',
        updatedAt: '2026-12-01T08:00:00.000Z',
      },
    ])
    const virtual = virtualOccurrences([rule], [], '2026-12-28', '2027-02-07', TODAY, leave)
    const grid = buildMonth('2027-01-01', virtual, TODAY, leave, {
      mode: 'category',
      categories,
    })
    const jan4 = day(grid, '2027-01-04')?.chips ?? []
    expect(jan4).toHaveLength(1)
    expect(jan4[0]).toMatchObject({ count: 3, postponed: true, late: false })
    expect(day(grid, '2027-01-11')?.chips[0]).toMatchObject({ count: 1, postponed: false })
  })

  it('montre une tâche en retard aujourd’hui, comme les autres vues, marquée en retard', () => {
    const grid = month([
      task({ plannedDate: '2026-12-08' }),
      task({ plannedDate: '2026-11-20' }),
      task({ plannedDate: '2026-12-08', status: 'done', completedAt: '2026-12-08T10:00:00Z' }),
      task({ plannedDate: '2026-12-11' }),
    ])
    expect(day(grid, '2026-12-08')?.chips).toEqual([])
    expect(day(grid, TODAY)?.chips.map((c) => c.late)).toEqual([true, true])
    expect(day(grid, '2026-12-11')?.chips[0]?.late).toBe(false)
  })

  it('rétrécit les colonnes des jours non travaillés', () => {
    const rest = restColumns(month([]))
    expect(rest).toEqual([false, false, false, false, false, true, true])
    const widths = columnWidths(rest).map(parseFloat)
    expect(widths[5]! / widths[0]!).toBeCloseTo(0.6)
    expect(widths.reduce((a, b) => a + b, 0)).toBeCloseTo(100)
  })
})
