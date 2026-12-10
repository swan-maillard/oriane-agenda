import { addDays, parseISODate } from './dates'
import type { ISODate } from './model'

/** French labels for dates; formatting runs in UTC on calendar dates so no shift happens. */

const fmtCache = new Map<string, Intl.DateTimeFormat>()

function fmt(options: Intl.DateTimeFormatOptions): Intl.DateTimeFormat {
  const key = JSON.stringify(options)
  let f = fmtCache.get(key)
  if (!f) {
    f = new Intl.DateTimeFormat('fr-FR', { ...options, timeZone: 'UTC' })
    fmtCache.set(key, f)
  }
  return f
}

/** « lundi 21 décembre », with the year only when it differs from `today`'s. */
export function formatLongDate(date: ISODate, today: ISODate): string {
  const withYear = date.slice(0, 4) !== today.slice(0, 4)
  return fmt({
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    ...(withYear ? { year: 'numeric' } : {}),
  }).format(parseISODate(date))
}

/** « lun. 21 déc. » */
export function formatShortDate(date: ISODate): string {
  return fmt({ weekday: 'short', day: 'numeric', month: 'short' }).format(parseISODate(date))
}

/** « 21 déc. » */
export function formatDayMonth(date: ISODate): string {
  return fmt({ day: 'numeric', month: 'short' }).format(parseISODate(date))
}

/** « décembre 2026 » */
export function formatMonthTitle(date: ISODate): string {
  return fmt({ month: 'long', year: 'numeric' }).format(parseISODate(date))
}

/** « lundi » */
export function formatWeekdayName(date: ISODate): string {
  return fmt({ weekday: 'long' }).format(parseISODate(date))
}

function capitalize(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1)
}

/** « Aujourd'hui », « Demain », « Hier », otherwise the long date with a capital. */
export function relativeDayLabel(date: ISODate, today: ISODate): string {
  if (date === today) return "Aujourd'hui"
  if (date === addDays(today, 1)) return 'Demain'
  if (date === addDays(today, -1)) return 'Hier'
  return capitalize(formatLongDate(date, today))
}

/** « Aujourd'hui · jeudi 10 décembre », « Demain · … », otherwise the long date with a capital. */
export function dayHeading(date: ISODate, today: ISODate): string {
  const relative = relativeDayLabel(date, today)
  const long = formatLongDate(date, today)
  return relative === capitalize(long) ? relative : `${relative} · ${long}`
}

/** « 7 au 11 décembre », « 30 novembre au 4 décembre », years only when not `today`'s. */
export function formatDateRange(from: ISODate, to: ISODate, today: ISODate): string {
  const year = (d: ISODate) => d.slice(0, 4)
  const showYear = year(from) !== year(to) || year(from) !== year(today)
  const day = (d: ISODate) => fmt({ day: 'numeric' }).format(parseISODate(d))
  const dayMonth = (d: ISODate, withYear: boolean) =>
    fmt({ day: 'numeric', month: 'long', ...(withYear ? { year: 'numeric' } : {}) }).format(
      parseISODate(d),
    )
  const start =
    from.slice(0, 7) === to.slice(0, 7) ? day(from) : dayMonth(from, year(from) !== year(to))
  return `${start} au ${dayMonth(to, showYear)}`
}

/** « 1 tâche », « 2 tâches », « 0 tâche » (French singular for 0 and 1). */
export function plural(n: number, singular: string, pluralForm: string = `${singular}s`): string {
  return `${n} ${Math.abs(n) < 2 ? singular : pluralForm}`
}
