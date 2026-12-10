import {
  addDays,
  diffDays,
  formatLongDate,
  startOfWeek,
  type ISODate,
  type WorkCalendar,
} from '@oriane/domain'

export interface DateShortcut {
  label: string
  date: ISODate
  /** The date in full, for the accessible name. */
  words: string
}

const capitalised = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)

/** A day within the week ahead by its weekday alone (« Lundi »), a later one in full. */
function dayLabel(date: ISODate, today: ISODate): string {
  const words = formatLongDate(date, today)
  return capitalised(diffDays(today, date) <= 6 ? (words.split(' ')[0] ?? words) : words)
}

/**
 * One-click dates for a new task (§3.3): today, the next workday, next week's first workday.
 * Days off are skipped and a date already offered is not repeated.
 */
export function dateShortcuts(today: ISODate, cal: WorkCalendar): DateShortcut[] {
  const out: DateShortcut[] = []
  const add = (date: ISODate, label: string) => {
    if (!out.some((s) => s.date === date))
      out.push({ label, date, words: formatLongDate(date, today) })
  }
  if (cal.isWorkday(today)) add(today, "Aujourd'hui")
  const next = cal.nextWorkday(today)
  add(next, next === addDays(today, 1) ? 'Demain' : dayLabel(next, today))
  const week = cal.workdayOnOrAfter(addDays(startOfWeek(today), 7))
  add(week, dayLabel(week, today))
  return out
}
