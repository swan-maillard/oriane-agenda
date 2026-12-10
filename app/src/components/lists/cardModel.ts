import {
  diffDays,
  dueState,
  formatDayMonth,
  formatShortDate,
  formatWeekdayName,
  isActive,
  taskColorKey,
  timeIn,
  type Category,
  type ColorMode,
  type ISODate,
  type Task,
  type WorkCalendar,
} from '@oriane/domain'
import { DEFAULT_KEY, type PaletteKey } from '@/styles/palette'

export interface CardContext {
  today: ISODate
  calendar: WorkCalendar
  categories: readonly Category[]
  mode: ColorMode
}

/** Planned day of a late task: « hier », the weekday within a week, else « 30 nov. ». */
export function lateSinceLabel(planned: ISODate, today: ISODate): string {
  const days = diffDays(planned, today)
  if (days === 1) return 'hier'
  return days < 7 ? formatWeekdayName(planned) : formatDayMonth(planned)
}

/** « Terminée à 9 h 30 » (Paris time) for a done task. */
export function completedAtLabel(completedAt: string | null): string | undefined {
  if (!completedAt) return undefined
  const { hour, minute } = timeIn(new Date(completedAt))
  return `Terminée à ${hour} h ${String(minute).padStart(2, '0')}`
}

/**
 * Everything `TaskCard` shows about a task in a list. The category label shows in every colour
 * mode (a list mixes categories); a late task says so instead of its plain date.
 */
export function cardModel(task: Task, ctx: CardContext, showPlannedDate = true) {
  const category = ctx.categories.find((c) => c.id === task.categoryId) ?? null
  const key = taskColorKey(task, ctx.mode, ctx.categories)
  // A far deadline still shows on the card, as « Limite … », so a task dated only by it is readable.
  const due =
    dueState(task, ctx.today, ctx.calendar) ?? (isActive(task) && task.dueDate ? 'soon' : null)
  const late = isActive(task) && !!task.plannedDate && task.plannedDate < ctx.today
  return {
    title: task.title,
    status: task.status,
    priority: task.priority,
    colorKey: (key === 'neutre' ? DEFAULT_KEY : key) as PaletteKey,
    categoryName: category?.name ?? null,
    categoryColor: category?.color ?? null,
    showCategory: true,
    dueState: due,
    dueLabel: due === 'soon' && task.dueDate ? formatShortDate(task.dueDate) : undefined,
    carriedFrom: late && task.plannedDate ? lateSinceLabel(task.plannedDate, ctx.today) : undefined,
    showDate:
      showPlannedDate && task.plannedDate && !late ? formatShortDate(task.plannedDate) : undefined,
  }
}
