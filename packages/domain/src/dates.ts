import type { ISODate } from './model'

/** Calendar-date arithmetic on `YYYY-MM-DD` strings; UTC internally so no DST shift. */

export const PARIS = 'Europe/Paris'
const DAY_MS = 86_400_000
const ISO_RE = /^(\d{4})-(\d{2})-(\d{2})$/

export function isISODate(value: unknown): value is ISODate {
  if (typeof value !== 'string') return false
  const m = ISO_RE.exec(value)
  if (!m) return false
  const d = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])))
  return formatISODate(d) === value
}

/** Parses to a Date at 00:00 UTC. Throws on a malformed date. */
export function parseISODate(date: ISODate): Date {
  if (!isISODate(date)) throw new Error(`invalid date: ${date}`)
  const [y, m, d] = date.split('-').map(Number) as [number, number, number]
  return new Date(Date.UTC(y, m - 1, d))
}

export function formatISODate(d: Date): ISODate {
  const y = String(d.getUTCFullYear()).padStart(4, '0')
  const m = String(d.getUTCMonth() + 1).padStart(2, '0')
  const day = String(d.getUTCDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

export function makeDate(year: number, month: number, day: number): ISODate {
  return formatISODate(new Date(Date.UTC(year, month - 1, day)))
}

export function addDays(date: ISODate, n: number): ISODate {
  return formatISODate(new Date(parseISODate(date).getTime() + n * DAY_MS))
}

/** `b - a` in days. */
export function diffDays(a: ISODate, b: ISODate): number {
  return Math.round((parseISODate(b).getTime() - parseISODate(a).getTime()) / DAY_MS)
}

/** 1 = Monday … 7 = Sunday. */
export function isoWeekday(date: ISODate): number {
  const d = parseISODate(date).getUTCDay()
  return d === 0 ? 7 : d
}

/** The Monday of the week holding `date`. */
export function startOfWeek(date: ISODate): ISODate {
  return addDays(date, 1 - isoWeekday(date))
}

export function lastDayOfMonth(year: number, month: number): number {
  return new Date(Date.UTC(year, month, 0)).getUTCDate()
}

/** Adds months, clamping the day to the end of the target month (31 Jan + 1 → 28/29 Feb). */
export function addMonths(date: ISODate, n: number): ISODate {
  const d = parseISODate(date)
  const total = d.getUTCFullYear() * 12 + d.getUTCMonth() + n
  const year = Math.floor(total / 12)
  const month = (total % 12) + 1
  return makeDate(year, month, Math.min(d.getUTCDate(), lastDayOfMonth(year, month)))
}

export function startOfMonth(date: ISODate): ISODate {
  return `${date.slice(0, 7)}-01`
}

export function compareDates(a: ISODate, b: ISODate): number {
  return a < b ? -1 : a > b ? 1 : 0
}

export function minDate(...dates: ISODate[]): ISODate | null {
  return dates.length ? dates.reduce((m, d) => (d < m ? d : m)) : null
}

export function maxDate(...dates: ISODate[]): ISODate | null {
  return dates.length ? dates.reduce((m, d) => (d > m ? d : m)) : null
}

/** Inclusive range check. */
export function isBetween(date: ISODate, from: ISODate, to: ISODate): boolean {
  return date >= from && date <= to
}

/** Every date from `from` to `to`, inclusive. */
export function eachDay(from: ISODate, to: ISODate): ISODate[] {
  const out: ISODate[] = []
  for (let d = from; d <= to; d = addDays(d, 1)) out.push(d)
  return out
}

const formats = new Map<string, Intl.DateTimeFormat>()
const QUARTER = 900_000
// Zone offset (ms) per quarter hour: offsets only change on a quarter hour, and formatToParts
// is slow enough to dominate the review on a year of history.
const offsets = new Map<string, number>()

function offsetAt(ms: number, timeZone: string): number {
  const key = `${timeZone}|${Math.floor(ms / QUARTER)}`
  let offset = offsets.get(key)
  if (offset !== undefined) return offset
  let fmt = formats.get(timeZone)
  if (!fmt) {
    fmt = new Intl.DateTimeFormat('en-GB', {
      timeZone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23',
    })
    formats.set(timeZone, fmt)
  }
  const at = Math.floor(ms / QUARTER) * QUARTER
  const p: Record<string, number> = {}
  for (const part of fmt.formatToParts(new Date(at))) p[part.type] = Number(part.value)
  offset = Date.UTC(p.year!, p.month! - 1, p.day!, p.hour!, p.minute!) - at
  if (offsets.size > 50_000) offsets.clear()
  offsets.set(key, offset)
  return offset
}

const pad = (n: number) => String(n).padStart(2, '0')

function zoneParts(now: Date, timeZone: string): Record<string, string> {
  const local = new Date(now.getTime() + offsetAt(now.getTime(), timeZone))
  return {
    year: String(local.getUTCFullYear()),
    month: pad(local.getUTCMonth() + 1),
    day: pad(local.getUTCDate()),
    hour: pad(local.getUTCHours()),
    minute: pad(local.getUTCMinutes()),
  }
}

/** The calendar date of an instant in a time zone (Paris by default). */
export function todayIn(now: Date, timeZone: string = PARIS): ISODate {
  const p = zoneParts(now, timeZone)
  return `${p.year}-${p.month}-${p.day}`
}

/** The calendar date of an ISO instant string, in Paris. */
export function dateOfInstant(instant: string, timeZone: string = PARIS): ISODate {
  return todayIn(new Date(instant), timeZone)
}

/** Hour (0–23) and minutes of an instant in a time zone. */
export function timeIn(now: Date, timeZone: string = PARIS): { hour: number; minute: number } {
  const p = zoneParts(now, timeZone)
  return { hour: Number(p.hour), minute: Number(p.minute) }
}
