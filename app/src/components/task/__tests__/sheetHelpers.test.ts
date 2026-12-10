import { createWorkCalendar, defaultSettings } from '@oriane/domain'
import { describe, expect, it } from 'vitest'
import { dateShortcuts } from '../dateShortcuts'
import { lateSinceText } from '../taskText'

const cal = createWorkCalendar(defaultSettings, [])

describe('dateShortcuts', () => {
  it('offers today, tomorrow and next Monday on a Thursday', () => {
    expect(dateShortcuts('2026-12-10', cal).map((s) => [s.label, s.date])).toEqual([
      ["Aujourd'hui", '2026-12-10'],
      ['Demain', '2026-12-11'],
      ['Lundi', '2026-12-14'],
    ])
  })

  it('does not repeat Monday on a Friday', () => {
    expect(dateShortcuts('2026-12-11', cal).map((s) => s.label)).toEqual(["Aujourd'hui", 'Lundi'])
  })

  it('skips today on a day off and gives the date in full', () => {
    const [first] = dateShortcuts('2026-12-12', cal)
    expect(first).toEqual({ label: 'Lundi', date: '2026-12-14', words: 'lundi 14 décembre' })
  })

  it('names a later first workday in full', () => {
    const offOnMonday = createWorkCalendar(defaultSettings, [
      {
        id: 'a',
        kind: 'leave',
        startDate: '2026-12-14',
        endDate: '2026-12-21',
        label: 'Congé',
        updatedAt: '2026-12-01T08:00:00.000Z',
      },
    ])
    const later = dateShortcuts('2026-12-11', offOnMonday).at(-1)
    expect(later?.label).toBe('Mardi 22 décembre')
  })
})

describe('lateSinceText', () => {
  it('says since when a past planned task is late', () => {
    expect(lateSinceText({ status: 'todo', plannedDate: '2026-12-08' }, '2026-12-10')).toBe(
      'En retard depuis mardi 8 décembre',
    )
  })

  it('stays silent for today, no date or a done task', () => {
    expect(lateSinceText({ status: 'todo', plannedDate: '2026-12-10' }, '2026-12-10')).toBeNull()
    expect(lateSinceText({ status: 'follow', plannedDate: null }, '2026-12-10')).toBeNull()
    expect(lateSinceText({ status: 'done', plannedDate: '2026-12-01' }, '2026-12-10')).toBeNull()
  })
})
