import { describe, expect, it } from 'vitest'
import {
  addDays,
  addMonths,
  compareDates,
  dateOfInstant,
  diffDays,
  eachDay,
  isBetween,
  isISODate,
  isoWeekday,
  lastDayOfMonth,
  maxDate,
  minDate,
  parseISODate,
  startOfMonth,
  startOfWeek,
  timeIn,
  todayIn,
} from '../dates'
import {
  dayHeading,
  formatDateRange,
  formatDayMonth,
  formatLongDate,
  formatMonthTitle,
  formatShortDate,
  formatWeekdayName,
  plural,
  relativeDayLabel,
} from '../format'

describe('dates: calendar arithmetic without time zone shifts', () => {
  it('validates and parses YYYY-MM-DD', () => {
    expect(isISODate('2026-02-29')).toBe(false)
    expect(isISODate('2028-02-29')).toBe(true)
    expect(isISODate('2026-1-01')).toBe(false)
    expect(isISODate(20260101)).toBe(false)
    expect(() => parseISODate('nope')).toThrow('invalid date')
  })

  it('adds days across the DST change and years', () => {
    expect(addDays('2026-03-28', 1)).toBe('2026-03-29')
    expect(addDays('2026-03-29', 1)).toBe('2026-03-30')
    expect(addDays('2026-10-25', 1)).toBe('2026-10-26')
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01')
    expect(addDays('2027-01-01', -1)).toBe('2026-12-31')
    expect(diffDays('2026-03-01', '2026-04-01')).toBe(31)
  })

  it('gives ISO weekdays and Monday week starts', () => {
    expect(isoWeekday('2026-12-10')).toBe(4)
    expect(isoWeekday('2026-12-13')).toBe(7)
    expect(startOfWeek('2026-12-13')).toBe('2026-12-07')
    expect(startOfWeek('2026-12-07')).toBe('2026-12-07')
    expect(startOfMonth('2026-12-10')).toBe('2026-12-01')
  })

  it('adds months with clamping to the last day', () => {
    expect(addMonths('2027-01-31', 1)).toBe('2027-02-28')
    expect(addMonths('2028-01-31', 1)).toBe('2028-02-29')
    expect(addMonths('2026-12-15', 1)).toBe('2027-01-15')
    expect(addMonths('2027-01-15', -1)).toBe('2026-12-15')
    expect(lastDayOfMonth(2026, 11)).toBe(30)
  })

  it('compares, bounds and lists dates', () => {
    expect(compareDates('2026-01-01', '2026-01-02')).toBe(-1)
    expect(compareDates('2026-01-02', '2026-01-01')).toBe(1)
    expect(compareDates('2026-01-01', '2026-01-01')).toBe(0)
    expect(minDate('2026-05-01', '2026-01-01')).toBe('2026-01-01')
    expect(maxDate('2026-05-01', '2026-01-01')).toBe('2026-05-01')
    expect(minDate()).toBeNull()
    expect(maxDate()).toBeNull()
    expect(isBetween('2026-01-02', '2026-01-01', '2026-01-02')).toBe(true)
    expect(eachDay('2026-12-30', '2027-01-01')).toEqual(['2026-12-30', '2026-12-31', '2027-01-01'])
  })

  it('computes today in Paris, not in UTC', () => {
    expect(todayIn(new Date('2026-12-10T23:30:00Z'))).toBe('2026-12-11')
    expect(todayIn(new Date('2026-07-10T22:30:00Z'))).toBe('2026-07-11')
    expect(todayIn(new Date('2026-07-10T21:30:00Z'))).toBe('2026-07-10')
    expect(dateOfInstant('2026-12-31T23:10:00Z')).toBe('2027-01-01')
    expect(timeIn(new Date('2026-12-11T14:05:00Z'))).toEqual({ hour: 15, minute: 5 })
    expect(todayIn(new Date('2026-12-10T23:30:00Z'), 'UTC')).toBe('2026-12-10')
  })

  it('matches Intl minute by minute across daylight saving changes', () => {
    const cases: [string, string][] = [
      ['Europe/Paris', '2026-03-29T00:00:00Z'],
      ['Europe/Paris', '2026-10-25T00:00:00Z'],
      ['America/St_Johns', '2026-11-01T04:00:00Z'],
      ['Asia/Kathmandu', '2026-06-01T00:00:00Z'],
    ]
    for (const [zone, from] of cases) {
      const fmt = new Intl.DateTimeFormat('sv-SE', {
        timeZone: zone,
        dateStyle: 'short',
        timeStyle: 'short',
      })
      for (let m = 0; m < 4 * 60; m += 7) {
        const at = new Date(Date.parse(from) + m * 60_000)
        const { hour, minute } = timeIn(at, zone)
        const time = `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`
        expect(`${todayIn(at, zone)} ${time}`).toBe(fmt.format(at))
      }
    }
  })
})

describe('format: French labels', () => {
  it('writes the long date, with the year only when it is not the current year', () => {
    expect(formatLongDate('2026-12-21', '2026-12-10')).toBe('lundi 21 décembre')
    expect(formatLongDate('2027-01-04', '2026-12-10')).toBe('lundi 4 janvier 2027')
  })

  it('writes short dates, month titles and weekday names', () => {
    expect(formatShortDate('2026-12-21')).toBe('lun. 21 déc.')
    expect(formatDayMonth('2026-12-21')).toBe('21 déc.')
    expect(formatMonthTitle('2026-12-21')).toBe('décembre 2026')
    expect(formatWeekdayName('2026-12-21')).toBe('lundi')
  })

  it('labels relative days', () => {
    expect(relativeDayLabel('2026-12-10', '2026-12-10')).toBe("Aujourd'hui")
    expect(relativeDayLabel('2026-12-11', '2026-12-10')).toBe('Demain')
    expect(relativeDayLabel('2026-12-09', '2026-12-10')).toBe('Hier')
    expect(relativeDayLabel('2026-12-14', '2026-12-10')).toBe('Lundi 14 décembre')
  })

  it('heads a day with its relative name and its date', () => {
    expect(dayHeading('2026-12-10', '2026-12-10')).toBe("Aujourd'hui · jeudi 10 décembre")
    expect(dayHeading('2026-12-11', '2026-12-10')).toBe('Demain · vendredi 11 décembre')
    expect(dayHeading('2026-12-14', '2026-12-10')).toBe('Lundi 14 décembre')
  })

  it('writes a range of days, the month and year once when shared', () => {
    expect(formatDateRange('2026-12-07', '2026-12-11', '2026-12-10')).toBe('7 au 11 décembre')
    expect(formatDateRange('2026-11-30', '2026-12-04', '2026-12-10')).toBe(
      '30 novembre au 4 décembre',
    )
    expect(formatDateRange('2026-12-28', '2027-01-01', '2026-12-10')).toBe(
      '28 décembre 2026 au 1 janvier 2027',
    )
    expect(formatDateRange('2027-01-04', '2027-01-08', '2026-12-10')).toBe('4 au 8 janvier 2027')
  })

  it('pluralises counters the French way', () => {
    expect(plural(0, 'tâche')).toBe('0 tâche')
    expect(plural(1, 'tâche')).toBe('1 tâche')
    expect(plural(2, 'tâche')).toBe('2 tâches')
    expect(plural(3, 'suivi effectué', 'suivis effectués')).toBe('3 suivis effectués')
  })
})
