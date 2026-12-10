import {
  addDays,
  completedOn,
  formatLongDate,
  relativeDayLabel,
  startOfWeek,
  type ISODate,
  type Task,
} from '@oriane/domain'

export type Period = 'all' | 'today' | 'week' | 'custom'

export const PERIOD_OPTIONS: { value: Period; label: string }[] = [
  { value: 'all', label: 'Tout' },
  { value: 'today', label: "Aujourd'hui" },
  { value: 'week', label: 'Cette semaine' },
  { value: 'custom', label: 'Période' },
]

/** Inclusive Paris-date range of a period; an open end means « no limit ». */
export function periodRange(
  period: Period,
  today: ISODate,
  custom: { from: ISODate | null; to: ISODate | null },
): { from?: ISODate; to?: ISODate } {
  if (period === 'today') return { from: today, to: today }
  if (period === 'week') {
    const monday = startOfWeek(today)
    return { from: monday, to: addDays(monday, 6) }
  }
  if (period === 'custom') {
    return { ...(custom.from && { from: custom.from }), ...(custom.to && { to: custom.to }) }
  }
  return {}
}

export interface DayGroup {
  date: ISODate
  title: string
  tasks: Task[]
}

/** Tasks already sorted newest first, grouped by completion day. */
export function groupByDay(tasks: readonly Task[], today: ISODate): DayGroup[] {
  const groups: DayGroup[] = []
  for (const task of tasks) {
    const date = completedOn(task)
    if (date === null) continue
    const last = groups[groups.length - 1]
    if (last && last.date === date) last.tasks.push(task)
    else groups.push({ date, title: dayTitle(date, today), tasks: [task] })
  }
  return groups
}

/** « Aujourd'hui · jeudi 10 décembre », « Hier · mercredi 9 décembre », else « Lundi 7 décembre ». */
export function dayTitle(date: ISODate, today: ISODate): string {
  const relative = relativeDayLabel(date, today)
  const long = formatLongDate(date, today)
  return relative.toLowerCase() === long ? relative : `${relative} · ${long}`
}
