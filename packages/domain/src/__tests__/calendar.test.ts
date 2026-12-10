import { describe, expect, it } from 'vitest'
import { easterSunday, frenchHolidays } from '../calendar'
import { leave, makeCal } from './fixtures'

const dates = (year: number) => frenchHolidays(year).map((h) => h.date)

describe('§6.6 French public holidays', () => {
  it('computes Easter by the anonymous Gregorian algorithm', () => {
    expect(easterSunday(2026)).toBe('2026-04-05')
    expect(easterSunday(2027)).toBe('2027-03-28')
    expect(easterSunday(2025)).toBe('2025-04-20')
    expect(easterSunday(2038)).toBe('2038-04-25')
  })

  it('lists the 11 holidays of 2026 with the Easter-based ones', () => {
    expect(dates(2026)).toEqual([
      '2026-01-01',
      '2026-04-06',
      '2026-05-01',
      '2026-05-08',
      '2026-05-14',
      '2026-05-25',
      '2026-07-14',
      '2026-08-15',
      '2026-11-01',
      '2026-11-11',
      '2026-12-25',
    ])
  })

  it('places Easter Monday, Ascension and Whit Monday in 2027', () => {
    const h = frenchHolidays(2027)
    expect(h.find((x) => x.name === 'Lundi de Pâques')?.date).toBe('2027-03-29')
    expect(h.find((x) => x.name === 'Ascension')?.date).toBe('2027-05-06')
    expect(h.find((x) => x.name === 'Lundi de Pentecôte')?.date).toBe('2027-05-17')
  })

  it('keeps metropolitan France only: no Good Friday, no 26 December', () => {
    expect(dates(2026)).not.toContain('2026-04-03')
    expect(dates(2026)).not.toContain('2026-12-26')
  })
})

describe('§6.6 work calendar', () => {
  it('classifies weekends, holidays, leave and absences, with French labels', () => {
    const cal = makeCal([
      leave('2026-12-21', '2026-12-24'),
      leave('2026-12-30', '2026-12-30', 'absence'),
    ])
    expect(cal.dayInfo('2026-12-10')).toEqual({ date: '2026-12-10', kind: 'workday' })
    expect(cal.dayInfo('2026-12-12').kind).toBe('weekend')
    expect(cal.dayInfo('2026-12-25')).toEqual({
      date: '2026-12-25',
      kind: 'holiday',
      label: 'Noël',
    })
    expect(cal.dayInfo('2026-12-21')).toEqual({
      date: '2026-12-21',
      kind: 'leave',
      label: 'Congés',
    })
    expect(cal.dayInfo('2026-12-24').kind).toBe('leave')
    expect(cal.dayInfo('2026-12-30').kind).toBe('absence')
    expect(cal.holidayName('2026-12-10')).toBeNull()
  })

  it('omits the label of an absence without one', () => {
    const cal = makeCal([{ ...leave('2026-12-14', '2026-12-14'), label: '' }])
    expect(cal.dayInfo('2026-12-14')).toEqual({ date: '2026-12-14', kind: 'leave' })
  })

  it('applies extra and removed holidays from the settings', () => {
    const cal = makeCal([], { extraHolidays: ['2026-12-24'], removedHolidays: ['2026-05-25'] })
    expect(cal.dayInfo('2026-12-24')).toEqual({
      date: '2026-12-24',
      kind: 'holiday',
      label: 'Jour férié',
    })
    expect(cal.isWorkday('2026-05-25')).toBe(true)
  })

  it('uses the configured weekdays', () => {
    const cal = makeCal([], { workdays: [1, 2, 3, 4] })
    expect(cal.isWorkday('2026-12-11')).toBe(false)
    expect(cal.workdaysInWeek('2026-12-07')).toEqual([
      '2026-12-07',
      '2026-12-08',
      '2026-12-09',
      '2026-12-10',
    ])
    expect(cal.lastWorkdayOfWeek('2026-12-07')).toBe('2026-12-10')
  })

  it('finds next workdays across weekend, holiday and leave', () => {
    const cal = makeCal([leave('2026-12-28', '2026-12-31')])
    expect(cal.workdayOnOrAfter('2026-12-10')).toBe('2026-12-10')
    expect(cal.nextWorkday('2026-12-10')).toBe('2026-12-11')
    expect(cal.nextWorkday('2026-12-24')).toBe('2027-01-04')
    expect(cal.addWorkdays('2026-12-10', 2)).toBe('2026-12-14')
    expect(cal.addWorkdays('2026-12-10', 0)).toBe('2026-12-10')
    expect(cal.lastWorkdayOfWeek('2026-12-28')).toBeNull()
  })

  it('never loops forever when no day is worked', () => {
    const cal = makeCal([], { workdays: [] })
    expect(cal.workdayOnOrAfter('2026-12-10') > '2026-12-10').toBe(true)
  })
})
