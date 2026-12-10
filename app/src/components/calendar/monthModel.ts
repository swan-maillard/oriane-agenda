import {
  displayDate,
  monthGrid,
  type Category,
  type ColorMode,
  type DayInfo,
  type ISODate,
  type Priority,
  type Task,
  type TaskStatus,
  type WorkCalendar,
} from '@oriane/domain'
import { colorKeyFor, type ToneKey } from '@/styles/palette'

export interface DayChip {
  id: string
  title: string
  status: TaskStatus
  /** Marked like the planning cards: urgent and low only. */
  priority: Priority
  colorKey: ToneKey
  /** A future occurrence of a recurrence, not created yet: it cannot be opened. */
  virtual: boolean
  /** Occurrences of one recurrence landing on the same day, drawn as one chip (§9.10). */
  count: number
  /** Moved from its own date by the non-working-day rule. */
  postponed: boolean
  /** Its planned date is past. */
  late: boolean
}

/** The part of a leave or absence that falls in one week row of the month. */
export interface OffSpan {
  kind: 'leave' | 'absence'
  label: string
  /** First day of the span in its row: the label is drawn there, once. */
  start: boolean
  end: boolean
  /** Days from this one to the end of the span in the row. */
  days: number
}

export interface MonthDay {
  date: ISODate
  inMonth: boolean
  isToday: boolean
  info: DayInfo
  chips: DayChip[]
  off: OffSpan | null
}

/** A leave or absence as one run of days, weekends and holidays inside it included. */
export interface OffPeriod {
  kind: 'leave' | 'absence'
  label: string
  startDate: ISODate
  endDate: ISODate
}

const OFF_LABEL = { leave: 'Congé', absence: 'Absence' } as const

const offKind = (info: DayInfo) =>
  info.kind === 'leave' || info.kind === 'absence' ? info.kind : null
const offKey = (info: DayInfo) => `${info.kind}|${info.label ?? ''}`

/** Runs of leave or absence days with the same label, bridging the weekends and holidays inside. */
export function offPeriods(days: readonly { date: ISODate; info: DayInfo }[]): OffPeriod[] {
  const out: OffPeriod[] = []
  let i = 0
  while (i < days.length) {
    const first = days[i] as { date: ISODate; info: DayInfo }
    const kind = offKind(first.info)
    if (!kind) {
      i += 1
      continue
    }
    let last = i
    for (let k = i + 1; k < days.length; k++) {
      const info = (days[k] as { info: DayInfo }).info
      if (offKind(info) && offKey(info) === offKey(first.info)) last = k
      else if (info.kind !== 'weekend' && info.kind !== 'holiday') break
    }
    out.push({
      kind,
      label: first.info.label || OFF_LABEL[kind],
      startDate: first.date,
      endDate: (days[last] as { date: ISODate }).date,
    })
    i = last + 1
  }
  return out
}

function spanOf(row: readonly { date: ISODate }[], col: number, periods: OffPeriod[]) {
  const date = (row[col] as { date: ISODate }).date
  const p = periods.find((x) => date >= x.startDate && date <= x.endDate)
  if (!p) return null
  const inSpan = (c: number) => {
    const d = row[c]?.date
    return d !== undefined && d >= p.startDate && d <= p.endDate
  }
  let end = col
  while (inSpan(end + 1)) end += 1
  return {
    kind: p.kind,
    label: p.label,
    start: !inSpan(col - 1),
    end: end === col,
    days: end - col + 1,
  }
}

const RANK: Record<Priority, number> = { urgent: 0, moderate: 1, low: 2 }

type MonthTask = Task & { virtual?: true }

function chipsOf(
  tasks: MonthTask[],
  today: ISODate,
  colors: { mode: ColorMode; categories: readonly Category[] },
): DayChip[] {
  const chips: DayChip[] = []
  const byRecurrence = new Map<string, DayChip>()
  const sorted = [...tasks].sort(
    (a, b) =>
      RANK[a.priority] - RANK[b.priority] ||
      a.slot.localeCompare(b.slot) ||
      a.title.localeCompare(b.title, 'fr'),
  )
  for (const t of sorted) {
    const virtual = t.virtual === true
    const postponed = t.occurrenceDate !== null && t.occurrenceDate !== t.plannedDate
    const same = virtual && t.recurrenceId ? byRecurrence.get(t.recurrenceId) : undefined
    if (same) {
      same.count += 1
      same.postponed ||= postponed
      continue
    }
    const chip: DayChip = {
      id: t.id,
      title: t.title,
      status: t.status,
      priority: t.priority,
      virtual,
      count: 1,
      postponed,
      late: !virtual && t.plannedDate !== null && t.plannedDate < today,
      colorKey: colorKeyFor(colors.mode, {
        status: t.status,
        priority: t.priority,
        categoryColor: colors.categories.find((c) => c.id === t.categoryId)?.color ?? null,
      }),
    }
    if (virtual && t.recurrenceId) byRecurrence.set(t.recurrenceId, chip)
    chips.push(chip)
  }
  return chips
}

/**
 * The 6×7 month with its planned, not done tasks as chips (D13): urgent first, then half-day,
 * then title.
 */
export function buildMonth(
  month: ISODate,
  tasks: readonly MonthTask[],
  today: ISODate,
  cal: WorkCalendar,
  colors: { mode: ColorMode; categories: readonly Category[] },
): MonthDay[][] {
  const byDay = new Map<ISODate, MonthTask[]>()
  for (const task of tasks) {
    // Like the other views (§6.4): a late task shows on the first workday from today.
    const day = task.virtual ? task.plannedDate : (displayDate(task, today, cal)?.date ?? null)
    if (day) byDay.set(day, [...(byDay.get(day) ?? []), task])
  }
  const grid = monthGrid(month, [], today, cal)
  const periods = offPeriods(grid.flat())
  return grid.map((row) =>
    row.map((cell, col) => ({
      date: cell.date,
      off: spanOf(row, col, periods),
      inMonth: cell.inMonth,
      isToday: cell.isToday,
      info: cell.info,
      chips: chipsOf(byDay.get(cell.date) ?? [], today, colors),
    })),
  )
}

/** Weekday columns that are not worked (weekend kind on most rows): drawn narrower. */
export function restColumns(weeks: readonly MonthDay[][]): boolean[] {
  return Array.from(
    { length: 7 },
    (_, c) => weeks.filter((w) => w[c]?.info.kind === 'weekend').length * 2 > weeks.length,
  )
}

/** Column widths in percent, a rest column at 60 % of a worked one. */
export function columnWidths(rest: readonly boolean[]): string[] {
  const units = rest.reduce((sum, r) => sum + (r ? 0.6 : 1), 0)
  return rest.map((r) => `${(((r ? 0.6 : 1) / units) * 100).toFixed(3)}%`)
}
