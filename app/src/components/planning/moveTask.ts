import { planningWarnings, type ISODate, type Slot, type Task, type Uuid } from '@oriane/domain'
import { planningWarningText } from '@/components/task/taskText'
import { useToasts } from '@/components/ui/useToasts'
import { useTaskActions } from '@/composables/useTaskActions'
import { errorMessage } from '@/data/messages'
import { useDataStore } from '@/stores/data'

/** Where a card is shown: its displayed day (a late task shows on today) and half-day. */
export interface CardPlace {
  date: ISODate | null
  slot: Slot
}

/** A drop place; `index` counts the other cards of the target list. */
export interface MoveTarget extends CardPlace {
  index: number
}

export type MovePlan =
  | { kind: 'none' }
  | { kind: 'reorder'; index: number }
  | { kind: 'move'; date: ISODate | null; slot: Slot; index: number }

/** Same shown day and half-day: a reorder, never a report (§7.2); anything else moves. */
export function planMove(from: CardPlace, to: MoveTarget, currentIndex: number): MovePlan {
  if (from.date === to.date && from.slot === to.slot) {
    return to.index === currentIndex || to.date === null
      ? { kind: 'none' }
      : { kind: 'reorder', index: to.index }
  }
  return { kind: 'move', date: to.date, slot: to.slot, index: to.index }
}

/** Runs a move: reorder in place, or report (`postponeTask`, with « Annuler ») then rank. */
export function useMoveTask() {
  const actions = useTaskActions()
  const toasts = useToasts()
  const data = useDataStore()

  /** §9.6: a drop after the due date is allowed, and said in the « Annuler » banner. */
  function afterDueNote(task: Task, date: ISODate | null): string | null {
    const today = data.ctx().today
    const warning = planningWarnings(
      { status: task.status, plannedDate: date, dueDate: task.dueDate },
      today,
      data.calendar,
    ).find((w) => w.code === 'after_due')
    return warning ? planningWarningText(warning, today) : null
  }

  /** `list`: the ordered cards of the source list; `targetList`: those of the target. */
  function move(
    task: Task,
    from: CardPlace,
    to: MoveTarget,
    lists: { source: readonly Task[]; target: readonly Task[] },
  ): boolean {
    const plan = planMove(
      from,
      to,
      lists.source.findIndex((t) => t.id === task.id),
    )
    if (plan.kind === 'none') return false
    if (plan.kind === 'reorder') {
      actions.reorderInSlot(lists.source, task.id, plan.index)
      return true
    }
    const result = actions.postponeTask(
      task.id,
      { date: plan.date, slot: plan.slot },
      'drag',
      null,
      afterDueNote(task, plan.date),
    )
    if ('error' in result) {
      toasts.push({ message: errorMessage(result.error), actionLabel: 'Fermer' })
      return false
    }
    const others = lists.target.filter((t) => t.id !== task.id)
    if (plan.date !== null && plan.index < others.length) {
      actions.reorderInSlot([...others, result.task], task.id, plan.index)
    }
    return true
  }

  /** « Monter » (-1) or « Descendre » (+1) inside the shown half-day. */
  function shift(list: readonly Task[], id: Uuid, step: -1 | 1): boolean {
    const index = list.findIndex((t) => t.id === id)
    const to = index + step
    if (index < 0 || to < 0 || to >= list.length) return false
    actions.reorderInSlot(list, id, to)
    return true
  }

  return { move, shift }
}
