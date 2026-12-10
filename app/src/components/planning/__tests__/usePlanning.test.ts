import {
  buildWeek,
  createWorkCalendar,
  defaultSettings,
  type Recurrence,
  type Task,
} from '@oriane/domain'
import { describe, expect, it } from 'vitest'
import { withOffDays, withPreviews } from '../usePlanning'

const cal = createWorkCalendar(defaultSettings, [
  {
    id: 'c1',
    kind: 'leave',
    startDate: '2026-12-09',
    endDate: '2026-12-09',
    label: 'Congé',
    updatedAt: '2026-12-01T00:00:00Z',
  },
])

describe('withOffDays', () => {
  it('garde un jour de congé de la semaine, marqué comme tel', () => {
    const tasks: Task[] = []
    const week = buildWeek(tasks, '2026-12-07', '2026-12-10', cal)
    expect(week.map((d) => d.date)).not.toContain('2026-12-09')
    const days = withOffDays(week, '2026-12-07', [1, 2, 3, 4, 5], '2026-12-10', cal.dayInfo)
    expect(days.map((d) => d.date)).toEqual([
      '2026-12-07',
      '2026-12-08',
      '2026-12-09',
      '2026-12-10',
      '2026-12-11',
    ])
    expect(days[2]?.info.kind).toBe('leave')
    expect(days[3]?.isToday).toBe(true)
  })
})

describe('withPreviews', () => {
  const rule: Recurrence = {
    id: '6f1c9a52-3b7e-4d0a-9c11-2f5a8e7b4d10',
    template: {
      title: 'Mettre à jour le tableau de suivi',
      description: '',
      priority: 'moderate',
      categoryId: null,
      slot: 'morning',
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

  it('montre dans la semaine suivante l’occurrence pas encore créée (§8.3)', () => {
    const tasks = withPreviews([], [rule], '2026-12-14', '2026-12-20', '2026-12-10', cal)
    const week = buildWeek(tasks, '2026-12-14', '2026-12-10', cal)
    const monday = week.find((d) => d.date === '2026-12-14')
    expect(monday?.slots.morning.map((p) => p.task.title)).toEqual([rule.template.title])
  })

  it('ne prévoit rien pour aujourd’hui ni avant : ces occurrences sont créées', () => {
    expect(withPreviews([], [rule], '2026-12-07', '2026-12-13', '2026-12-10', cal)).toEqual([])
  })
})
