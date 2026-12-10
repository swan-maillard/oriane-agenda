// Calendar dates are `YYYY-MM-DD` strings; arithmetic runs in UTC so no time zone shifts a day.

export type DayInfo = { kind: 'weekend' | 'holiday' | 'leave'; label: string } | null

const toUtc = (date: string) => new Date(`${date}T00:00:00Z`)
const fromUtc = (d: Date) => d.toISOString().slice(0, 10)

export function addDays(date: string, days: number): string {
  const d = toUtc(date)
  d.setUTCDate(d.getUTCDate() + days)
  return fromUtc(d)
}

/** Same day `months` later, clamped to the month's last day (31 jan + 1 → 28/29 feb). */
export function addMonths(date: string, months: number): string {
  const d = toUtc(date)
  const day = d.getUTCDate()
  d.setUTCDate(1)
  d.setUTCMonth(d.getUTCMonth() + months)
  const last = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate()
  d.setUTCDate(Math.min(day, last))
  return fromUtc(d)
}

/** 0 = Monday … 6 = Sunday. */
export function weekdayIndex(date: string): number {
  return (toUtc(date).getUTCDay() + 6) % 7
}

/** Weeks (Monday first) covering the month of `date`, each a list of 7 dates. */
export function monthGrid(date: string): string[][] {
  const first = `${date.slice(0, 7)}-01`
  let cursor = addDays(first, -weekdayIndex(first))
  const weeks: string[][] = []
  do {
    weeks.push(Array.from({ length: 7 }, (_, i) => addDays(cursor, i)))
    cursor = addDays(cursor, 7)
  } while (cursor.slice(0, 7) === first.slice(0, 7))
  return weeks
}

const longFormat = new Intl.DateTimeFormat('fr-FR', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
  timeZone: 'UTC',
})
const longFormatYear = new Intl.DateTimeFormat('fr-FR', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  timeZone: 'UTC',
})
const monthFormat = new Intl.DateTimeFormat('fr-FR', {
  month: 'long',
  year: 'numeric',
  timeZone: 'UTC',
})

/** « jeudi 10 décembre », with the year when it differs from `today`'s. */
export function formatLong(date: string, today: string): string {
  const format = date.slice(0, 4) === today.slice(0, 4) ? longFormat : longFormatYear
  return format.format(toUtc(date))
}

export function formatMonth(date: string): string {
  const label = monthFormat.format(toUtc(date))
  return label.charAt(0).toUpperCase() + label.slice(1)
}

export function localToday(): string {
  const now = new Date()
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`
}
