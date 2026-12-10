import { isISODate } from './dates'
import type { Absence, ISODate } from './model'

export const TRASH_RETENTION_DAYS = 30

export type AbsenceError = 'label_too_long' | 'date_required' | 'end_before_start'

/** §10 : un congé ou une absence a deux dates, la fin n'est pas avant le début. */
export function validateAbsence(input: {
  label: string
  startDate: ISODate | null
  endDate: ISODate | null
}): AbsenceError | null {
  if (input.label.trim().length > 120) return 'label_too_long'
  const { startDate, endDate } = input
  if (!isISODate(startDate) || !isISODate(endDate)) return 'date_required'
  return endDate < startDate ? 'end_before_start' : null
}

/** Day a task of the trash is deleted for good, 30 days after it went there (§9.16). */
export function purgeDate(deletedAt: string, dateOfInstant: (instant: string) => ISODate): ISODate {
  const d = new Date(deletedAt)
  d.setUTCDate(d.getUTCDate() + TRASH_RETENTION_DAYS)
  return dateOfInstant(d.toISOString())
}

export const sortAbsences = (list: readonly Absence[]): Absence[] =>
  [...list].sort((a, b) => a.startDate.localeCompare(b.startDate) || a.id.localeCompare(b.id))
