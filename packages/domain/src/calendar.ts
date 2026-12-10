import { addDays, isoWeekday, makeDate } from './dates'
import type { Absence, ISODate, Settings } from './model'

export interface Holiday {
  date: ISODate
  name: string
}

export type DayKind = 'workday' | 'weekend' | 'holiday' | 'leave' | 'absence'

export interface DayInfo {
  date: ISODate
  kind: DayKind
  label?: string
}

/** Easter Sunday, anonymous Gregorian algorithm (Meeus/Jones/Butcher). */
export function easterSunday(year: number): ISODate {
  const a = year % 19
  const b = Math.floor(year / 100)
  const c = year % 100
  const d = Math.floor(b / 4)
  const e = b % 4
  const f = Math.floor((b + 8) / 25)
  const g = Math.floor((b - f + 1) / 3)
  const h = (19 * a + b - d - g + 15) % 30
  const i = Math.floor(c / 4)
  const k = c % 4
  const l = (32 + 2 * e + 2 * i - h - k) % 7
  const m = Math.floor((a + 11 * h + 22 * l) / 451)
  const month = Math.floor((h + l - 7 * m + 114) / 31)
  const day = ((h + l - 7 * m + 114) % 31) + 1
  return makeDate(year, month, day)
}

/** Public holidays of metropolitan France for a year, sorted by date. */
export function frenchHolidays(year: number): Holiday[] {
  const easter = easterSunday(year)
  const list: Holiday[] = [
    { date: makeDate(year, 1, 1), name: "Jour de l'an" },
    { date: addDays(easter, 1), name: 'Lundi de Pâques' },
    { date: makeDate(year, 5, 1), name: 'Fête du Travail' },
    { date: makeDate(year, 5, 8), name: 'Victoire 1945' },
    { date: addDays(easter, 39), name: 'Ascension' },
    { date: addDays(easter, 50), name: 'Lundi de Pentecôte' },
    { date: makeDate(year, 7, 14), name: 'Fête nationale' },
    { date: makeDate(year, 8, 15), name: 'Assomption' },
    { date: makeDate(year, 11, 1), name: 'Toussaint' },
    { date: makeDate(year, 11, 11), name: 'Armistice 1918' },
    { date: makeDate(year, 12, 25), name: 'Noël' },
  ]
  return list.sort((x, y) => (x.date < y.date ? -1 : 1))
}

export type CalendarSettings = Pick<Settings, 'workdays' | 'extraHolidays' | 'removedHolidays'>

export interface WorkCalendar {
  dayInfo(date: ISODate): DayInfo
  isWorkday(date: ISODate): boolean
  /** `date` itself if it is worked, else the next workday. */
  workdayOnOrAfter(date: ISODate): ISODate
  /** The first workday strictly after `date`. */
  nextWorkday(date: ISODate): ISODate
  /** Moves `n` workdays forward (n ≥ 0); 0 returns `date`. */
  addWorkdays(date: ISODate, n: number): ISODate
  workdaysInWeek(weekStart: ISODate): ISODate[]
  lastWorkdayOfWeek(weekStart: ISODate): ISODate | null
  holidayName(date: ISODate): string | null
}

/** Safety cap for workday searches (a settings mistake must not freeze the app). */
const MAX_SCAN = 800

export function createWorkCalendar(
  settings: CalendarSettings,
  absences: readonly Absence[] = [],
): WorkCalendar {
  const holidayCache = new Map<number, Map<ISODate, string>>()
  const removed = new Set(settings.removedHolidays)
  const workdays = new Set(settings.workdays)

  function holidaysOf(year: number): Map<ISODate, string> {
    let map = holidayCache.get(year)
    if (!map) {
      map = new Map()
      for (const h of frenchHolidays(year)) {
        if (!removed.has(h.date)) map.set(h.date, h.name)
      }
      for (const d of settings.extraHolidays) {
        if (Number(d.slice(0, 4)) === year && !map.has(d)) map.set(d, 'Jour férié')
      }
      holidayCache.set(year, map)
    }
    return map
  }

  function holidayName(date: ISODate): string | null {
    return holidaysOf(Number(date.slice(0, 4))).get(date) ?? null
  }

  function dayInfo(date: ISODate): DayInfo {
    const holiday = holidayName(date)
    if (holiday) return { date, kind: 'holiday', label: holiday }
    if (!workdays.has(isoWeekday(date))) return { date, kind: 'weekend' }
    const off = absences.find((a) => date >= a.startDate && date <= a.endDate)
    if (off) {
      return off.label ? { date, kind: off.kind, label: off.label } : { date, kind: off.kind }
    }
    return { date, kind: 'workday' }
  }

  const isWorkday = (date: ISODate): boolean => dayInfo(date).kind === 'workday'

  function workdayOnOrAfter(date: ISODate): ISODate {
    let d = date
    for (let i = 0; i < MAX_SCAN && !isWorkday(d); i++) d = addDays(d, 1)
    return d
  }

  const nextWorkday = (date: ISODate): ISODate => workdayOnOrAfter(addDays(date, 1))

  function addWorkdays(date: ISODate, n: number): ISODate {
    let d = date
    for (let i = 0; i < n; i++) d = nextWorkday(d)
    return d
  }

  function workdaysInWeek(weekStart: ISODate): ISODate[] {
    const out: ISODate[] = []
    for (let i = 0; i < 7; i++) {
      const d = addDays(weekStart, i)
      if (isWorkday(d)) out.push(d)
    }
    return out
  }

  function lastWorkdayOfWeek(weekStart: ISODate): ISODate | null {
    return workdaysInWeek(weekStart).at(-1) ?? null
  }

  return {
    dayInfo,
    isWorkday,
    workdayOnOrAfter,
    nextWorkday,
    addWorkdays,
    workdaysInWeek,
    lastWorkdayOfWeek,
    holidayName,
  }
}
