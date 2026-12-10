import { dateOfInstant, relativeDayLabel, timeIn, todayIn } from '@oriane/domain'

/** « Aujourd'hui à 9 h 05 », « Lundi 7 décembre à 17 h 30 » (Paris time). */
export function instantInWords(at: string, now = new Date()): string {
  const { hour, minute } = timeIn(new Date(at))
  const day = relativeDayLabel(dateOfInstant(at), todayIn(now))
  return `${day} à ${hour} h ${String(minute).padStart(2, '0')}`
}

/** Size of a copy, for the list: « 12 Ko », « 1,4 Mo ». */
export function sizeInWords(bytes: number): string {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} Ko`
  return `${(bytes / 1024 / 1024).toLocaleString('fr-FR', { maximumFractionDigits: 1 })} Mo`
}
