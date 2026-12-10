import {
  dateOfInstant,
  formatLongDate,
  type ISODate,
  type PlanningWarning,
  type Slot,
  type TaskEvent,
  type TaskStatus,
} from '@oriane/domain'

/** French wording of the task sheet: warnings and history sentences (writing.md). */

export const SLOT_LABEL: Record<Slot, string> = {
  morning: 'Matin',
  afternoon: 'Après-midi',
  none: 'Sans horaire',
}

const STATUS_WORD: Record<TaskStatus, string> = {
  todo: 'À faire',
  follow: 'Suivi',
  done: 'Terminée',
}

const PRIORITY_WORD: Record<string, string> = {
  urgent: 'urgente',
  moderate: 'modérée',
  low: 'faible',
}

const DAY_KIND: Record<string, string> = {
  weekend: 'un jour de week-end',
  holiday: 'un jour férié',
  leave: 'un jour de congé',
  absence: "un jour d'absence",
}

/** « le lundi 21 décembre », « le lundi 21 décembre au matin ». */
export function dateWords(date: ISODate, today: ISODate, slot: Slot = 'none'): string {
  const base = `le ${formatLongDate(date, today)}`
  if (slot === 'morning') return `${base} au matin`
  if (slot === 'afternoon') return `${base} après-midi`
  return base
}

/** §9.4 the sheet's calm late line, or null when the task is not late by its planned date. */
export function lateSinceText(
  fields: { status: TaskStatus; plannedDate: ISODate | null },
  today: ISODate,
): string | null {
  if (fields.status === 'done' || !fields.plannedDate || fields.plannedDate >= today) return null
  return `En retard depuis ${formatLongDate(fields.plannedDate, today)}`
}

/** §9.2, 9.3, 9.6, 9.7, in plain words; none blocks the save except the follow without date. */
export function planningWarningText(w: PlanningWarning, today: ISODate): string {
  switch (w.code) {
    case 'follow_without_date':
      return 'Choisissez une date de vérification pour ce suivi.'
    case 'past_date':
      return 'Cette date est passée : la tâche apparaîtra parmi les tâches en retard.'
    case 'after_due':
      return `Cette date tombe après la date limite, ${dateWords(w.dueDate, today)}.`
    case 'non_working_day': {
      const what = w.day.label ? `${DAY_KIND[w.day.kind]} (${w.day.label})` : DAY_KIND[w.day.kind]
      return `Le ${formatLongDate(w.date, today)} est ${what}.`
    }
  }
}

type Fields = {
  status?: TaskStatus
  plannedDate?: ISODate | null
  slot?: Slot
  dueDate?: ISODate | null
  priority?: string
  title?: string
}

function fields(event: TaskEvent, key: 'from' | 'to'): Fields {
  return (event.data[key] ?? {}) as Fields
}

function planned(f: Fields, today: ISODate): string {
  return f.plannedDate ? dateWords(f.plannedDate, today, f.slot) : 'sans date'
}

/** One readable sentence per history event, without its date. */
export function eventSentence(event: TaskEvent, today: ISODate): string {
  const from = fields(event, 'from')
  const to = fields(event, 'to')
  const category = event.data.categoryNameAtEvent as string | null | undefined
  switch (event.type) {
    case 'created':
      return to.plannedDate
        ? `Tâche créée, prévue ${planned(to, today)}.`
        : 'Tâche créée, sans date.'
    case 'status_changed':
      return `Statut passé de « ${STATUS_WORD[from.status ?? 'todo']} » à « ${STATUS_WORD[to.status ?? 'todo']} ».`
    case 'planned_changed':
      return to.plannedDate ? `Prévue ${planned(to, today)}.` : 'Date prévue retirée.'
    case 'postponed':
      return `Reportée ${planned(to, today)} (au lieu du ${from.plannedDate ? formatLongDate(from.plannedDate, today) : 'sans date'}).`
    case 'due_changed':
      return to.dueDate
        ? `Date limite fixée au ${formatLongDate(to.dueDate, today)}.`
        : 'Date limite retirée.'
    case 'priority_changed':
      return `Priorité passée de ${PRIORITY_WORD[from.priority ?? ''] ?? '?'} à ${PRIORITY_WORD[to.priority ?? ''] ?? '?'}.`
    case 'category_changed':
      return category ? `Catégorie : ${category}.` : 'Catégorie retirée.'
    case 'title_changed':
      return `Renommée « ${to.title ?? ''} ».`
    case 'follow_started':
      return `Passée en suivi, vérification prévue ${planned(to, today)}.`
    case 'reminder_done':
      return `Relance effectuée, prochaine vérification ${planned(to, today)}.`
    case 'check_done':
      return `Vérification effectuée, prochaine vérification ${planned(to, today)}.`
    case 'completed':
      return 'Tâche terminée.'
    case 'reopened':
      return `Tâche rouverte en « ${STATUS_WORD[to.status ?? 'todo']} ».`
    case 'comment':
      return 'Commentaire ajouté.'
    case 'deleted':
      return 'Mise à la corbeille.'
    case 'restored':
      return 'Restaurée depuis la corbeille.'
    case 'duplicated_from':
      return 'Créée en dupliquant une autre tâche.'
  }
}

export interface HistoryLine {
  id: string
  date: string
  sentence: string
  comment: string | null
}

/** Newest first, undone events left out, the date of each in words. */
export function historyLines(events: readonly TaskEvent[], today: ISODate): HistoryLine[] {
  return events
    .filter((e) => !e.undone)
    .slice()
    .sort((a, b) => b.at.localeCompare(a.at))
    .map((e) => {
      const day = dateOfInstant(e.at)
      const date = formatLongDate(day, today)
      return {
        id: e.id,
        date: date.charAt(0).toUpperCase() + date.slice(1),
        sentence: eventSentence(e, today),
        comment: e.comment,
      }
    })
}
