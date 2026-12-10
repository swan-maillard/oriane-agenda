import type { Recurrence } from '@oriane/domain'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { useDataStore } from '@/stores/data'
import { openData, refreshIfNewDay } from '../session'
import { setupData, teardownData } from './harness'

// Every Thursday: 10 December is the opening day, 17 December the next one.
const rule: Recurrence = {
  id: '6f1c9a52-3b7e-4d0a-9c11-2f5a8e7b4d10',
  template: {
    title: 'Point hebdo',
    description: '',
    priority: 'moderate',
    categoryId: null,
    slot: 'none',
    subtasks: [],
  },
  frequency: 'weekly',
  weekdays: [4],
  monthDay: null,
  startDate: '2026-12-01',
  endDate: null,
  nonWorkingRule: 'postpone',
  pausedFrom: null,
  pausedUntil: null,
  createdAt: '2026-12-01T08:00:00.000Z',
  updatedAt: '2026-12-01T08:00:00.000Z',
}

const planned = () =>
  useDataStore()
    .tasks.filter((t) => t.recurrenceId === rule.id)
    .map((t) => t.plannedDate)

afterEach(teardownData)

describe('application restée ouverte', () => {
  it('crée l’occurrence du jour quand la date de Paris change', async () => {
    setupData({ recurrences: [rule] })
    await openData()
    expect(planned()).not.toContain('2026-12-17')
    expect(refreshIfNewDay()).toBe(false)
    vi.setSystemTime(new Date('2026-12-16T22:59:30Z'))
    await vi.advanceTimersByTimeAsync(60_000)
    expect(planned().filter((d) => d === '2026-12-17')).toHaveLength(1)
  })

  it('ne fait rien avant l’ouverture', () => {
    setupData({ recurrences: [rule] })
    expect(refreshIfNewDay(new Date('2026-12-17T08:00:00Z'))).toBe(false)
  })
})
