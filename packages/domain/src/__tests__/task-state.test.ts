import { describe, expect, it } from 'vitest'
import {
  displayDate,
  dueState,
  expiredTrash,
  isActive,
  isDueOverdue,
  isLate,
  isPlanningOverdue,
} from '../task-state'
import { leave, makeCal, task, TODAY } from './fixtures'

const cal = makeCal()

describe('§5.2 / §9.1 / §9.4 / §9.5 task state', () => {
  it('active means not done and not in the trash', () => {
    expect(isActive(task())).toBe(true)
    expect(isActive(task({ status: 'follow', plannedDate: TODAY }))).toBe(true)
    expect(isActive(task({ status: 'done' }))).toBe(false)
    expect(isActive(task({ deletedAt: '2026-12-09T10:00:00Z' }))).toBe(false)
  })

  it('§9.4 a past planned date makes an active task late by planning', () => {
    expect(isPlanningOverdue(task({ plannedDate: '2026-12-09' }), TODAY)).toBe(true)
    expect(isPlanningOverdue(task({ plannedDate: TODAY }), TODAY)).toBe(false)
    expect(isPlanningOverdue(task({ plannedDate: '2026-12-09', status: 'done' }), TODAY)).toBe(
      false,
    )
  })

  it('§9.1 an undated task is never late by planning, but its due date still counts', () => {
    const undated = task({ dueDate: '2026-12-09' })
    expect(isPlanningOverdue(undated, TODAY)).toBe(false)
    expect(isDueOverdue(undated, TODAY)).toBe(true)
    expect(isLate(undated, TODAY)).toBe(true)
    expect(isLate(task(), TODAY)).toBe(false)
  })

  it('§5.2 due state: past, today, soon within 2 workdays, else nothing', () => {
    expect(dueState(task({ dueDate: '2026-12-09' }), TODAY, cal)).toBe('overdue')
    expect(dueState(task({ dueDate: TODAY }), TODAY, cal)).toBe('today')
    expect(dueState(task({ dueDate: '2026-12-11' }), TODAY, cal)).toBe('soon')
    expect(dueState(task({ dueDate: '2026-12-14' }), TODAY, cal)).toBe('soon')
    expect(dueState(task({ dueDate: '2026-12-15' }), TODAY, cal)).toBeNull()
    expect(dueState(task(), TODAY, cal)).toBeNull()
    expect(dueState(task({ dueDate: '2026-12-09', status: 'done' }), TODAY, cal)).toBeNull()
  })

  it('§5.2 "soon" spans a weekend: on Friday, a deadline on Tuesday is soon', () => {
    expect(dueState(task({ dueDate: '2026-12-15' }), '2026-12-11', cal)).toBe('soon')
    expect(dueState(task({ dueDate: '2026-12-13' }), '2026-12-11', cal)).toBe('soon')
    expect(dueState(task({ dueDate: '2026-12-16' }), '2026-12-11', cal)).toBeNull()
  })

  it('§5.2 the priority never changes with dates', () => {
    const t = task({ priority: 'low', dueDate: '2026-12-01' })
    dueState(t, TODAY, cal)
    expect(t.priority).toBe('low')
  })
})

describe('§6.4 / §6.6 / §9.4 / §9.8 carry-over', () => {
  it('§6.6 a task left on Friday reappears on Monday, or Tuesday when Monday is a holiday', () => {
    const friday = task({ plannedDate: '2026-05-22', slot: 'morning' })
    const p = displayDate(friday, '2026-05-23', cal)
    expect(p).toEqual({
      date: '2026-05-26',
      slot: 'morning',
      carried: true,
      originDate: '2026-05-22',
    })
    const noHoliday = makeCal([], { removedHolidays: ['2026-05-25'] })
    expect(displayDate(friday, '2026-05-23', noHoliday)?.date).toBe('2026-05-25')
  })

  it('§9.8 a late task skips weekend, holidays and leave, and keeps its planned date', () => {
    const c = makeCal([leave('2026-12-28', '2026-12-31')])
    const t = task({ plannedDate: '2026-12-24', dueDate: '2026-12-30' })
    expect(displayDate(t, '2026-12-25', c)).toMatchObject({
      date: '2027-01-04',
      carried: true,
      originDate: '2026-12-24',
    })
    expect(t.plannedDate).toBe('2026-12-24')
    expect(t.dueDate).toBe('2026-12-30')
  })

  it('§6.4 a late task shows on today when today is worked, day after day, once', () => {
    const t = task({ plannedDate: '2026-12-01', slot: 'afternoon' })
    expect(displayDate(t, TODAY, cal)).toMatchObject({
      date: TODAY,
      slot: 'afternoon',
      carried: true,
    })
    expect(displayDate(t, '2026-12-11', cal)?.date).toBe('2026-12-11')
  })

  it('a task planned on a non-working day that is today or later stays there', () => {
    expect(displayDate(task({ plannedDate: '2026-12-12' }), TODAY, cal)).toMatchObject({
      date: '2026-12-12',
      carried: false,
    })
    expect(displayDate(task({ plannedDate: '2026-12-12' }), '2026-12-12', cal)?.date).toBe(
      '2026-12-12',
    )
  })

  it('done, trashed and undated tasks have no placement', () => {
    expect(displayDate(task({ plannedDate: '2026-12-01', status: 'done' }), TODAY, cal)).toBeNull()
    expect(displayDate(task({ plannedDate: TODAY, deletedAt: 'x' }), TODAY, cal)).toBeNull()
    expect(displayDate(task(), TODAY, cal)).toBeNull()
  })
})

describe('§2.6 trash purge', () => {
  it('retire les tâches dans la corbeille depuis plus de 30 jours, et elles seules', () => {
    const now = new Date('2026-12-10T09:00:00Z')
    const old = task({ deletedAt: '2026-11-09T08:59:00Z' })
    const recent = task({ deletedAt: '2026-11-11T09:00:00Z' })
    const alive = task()
    expect(expiredTrash([old, recent, alive], now)).toEqual([old.id])
  })
})
