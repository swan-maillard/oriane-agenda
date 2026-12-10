import type { ISODate, LeaveDeadlineWarning } from '@oriane/domain'
import { dateWords } from '@/components/task/taskText'

/** §9.8: « Avant votre congé du lundi 21 décembre : 1 date limite tombe pendant votre absence ». */
export function leaveNoticeText(w: LeaveDeadlineWarning, today: ISODate): string {
  const what = w.absence.kind === 'leave' ? 'congé' : 'absence'
  const n = w.tasks.length
  const due = n === 1 ? '1 date limite tombe' : `${n} dates limites tombent`
  return `Avant votre ${what} du ${dateWords(w.absence.startDate, today).slice(3)} : ${due} pendant votre absence.`
}
