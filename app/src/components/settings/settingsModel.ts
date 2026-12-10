import {
  frenchHolidays,
  purgeDate,
  dateOfInstant,
  type ISODate,
  type Settings,
  type Task,
} from '@oriane/domain'

export const WEEKDAYS = [
  { day: 1, label: 'Lundi' },
  { day: 2, label: 'Mardi' },
  { day: 3, label: 'Mercredi' },
  { day: 4, label: 'Jeudi' },
  { day: 5, label: 'Vendredi' },
  { day: 6, label: 'Samedi' },
  { day: 7, label: 'Dimanche' },
]

/** Workdays after ticking or unticking one; at least one day stays worked (null: refused). */
export function toggleWorkday(
  workdays: readonly number[],
  day: number,
  on: boolean,
): number[] | null {
  const next = on ? [...new Set([...workdays, day])] : workdays.filter((d) => d !== day)
  return next.length === 0 ? null : next.sort((a, b) => a - b)
}

export interface HolidayRow {
  date: ISODate
  name: string
  removed: boolean
}

type HolidaySettings = Pick<Settings, 'extraHolidays' | 'removedHolidays'>

/** The holidays of a year: the legal ones (removable) and the ones added by hand. */
export function holidayRows(year: number, s: HolidaySettings): HolidayRow[] {
  const legal = frenchHolidays(year)
  const rows: HolidayRow[] = legal.map((h) => ({
    date: h.date,
    name: h.name,
    removed: s.removedHolidays.includes(h.date),
  }))
  const known = new Set(legal.map((h) => h.date))
  for (const date of s.extraHolidays) {
    if (date.startsWith(`${year}-`) && !known.has(date)) {
      rows.push({ date, name: 'Jour férié ajouté', removed: false })
    }
  }
  return rows.sort((a, b) => a.date.localeCompare(b.date))
}

type HolidayPatch = Pick<Settings, 'extraHolidays' | 'removedHolidays'>

/** Adds a day off: a removed legal holiday comes back, any other date is added by hand. */
export function addHoliday(s: HolidayPatch, date: ISODate): HolidayPatch {
  if (s.removedHolidays.includes(date)) {
    return { ...s, removedHolidays: s.removedHolidays.filter((d) => d !== date) }
  }
  if (s.extraHolidays.includes(date)) return s
  return { ...s, extraHolidays: [...s.extraHolidays, date].sort() }
}

/** Removes a day off: a hand-made one is deleted, a legal one is remembered as removed. */
export function removeHoliday(s: HolidayPatch, date: ISODate): HolidayPatch {
  if (s.extraHolidays.includes(date)) {
    return { ...s, extraHolidays: s.extraHolidays.filter((d) => d !== date) }
  }
  return { ...s, removedHolidays: [...new Set([...s.removedHolidays, date])].sort() }
}

export interface TrashRow {
  task: Task
  purgeOn: ISODate
}

/** Deleted tasks, the most recent first, with the day they go for good. */
export function trashRows(tasks: readonly Task[]): TrashRow[] {
  return tasks
    .filter((t): t is Task & { deletedAt: string } => t.deletedAt !== null)
    .sort((a, b) => b.deletedAt.localeCompare(a.deletedAt))
    .map((task) => ({ task, purgeOn: purgeDate(task.deletedAt, dateOfInstant) }))
}

export type SettingsSection = 'apparence' | 'organisation' | 'categories' | 'donnees' | 'corbeille'

/** The sections of Paramètres, in order; `?section=` in the address picks one. */
export const SETTINGS_SECTIONS: { id: SettingsSection; title: string }[] = [
  { id: 'apparence', title: 'Apparence' },
  { id: 'organisation', title: 'Organisation du travail' },
  { id: 'categories', title: 'Catégories' },
  { id: 'donnees', title: 'Sécurité et données' },
  { id: 'corbeille', title: 'Corbeille' },
]

export function sectionOf(query: unknown): SettingsSection {
  return SETTINGS_SECTIONS.find((s) => s.id === query)?.id ?? 'apparence'
}
