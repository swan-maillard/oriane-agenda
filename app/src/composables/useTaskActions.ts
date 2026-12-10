import * as domain from '@oriane/domain'
import type {
  ActionResult,
  ISODate,
  NewTaskInput,
  Slot,
  Task,
  TaskEvent,
  TaskPatch,
  Uuid,
} from '@oriane/domain'
import { prepareOccurrence } from '@/components/task/taskLookup'
import { dispatch } from '@/data/commands'
import { useDataStore } from '@/stores/data'
import { pushUndo } from './useUndo'

const NOT_FOUND: ActionResult = { error: 'not_found' }

/**
 * One function per user action. Each returns the domain result: `{ error }` when a rule refuses
 * (the caller shows `errorMessage(error)`), `{ task, events }` once the change is on screen and
 * on its way to the server.
 */
export function useTaskActions() {
  const data = useDataStore()

  /** The stored task, or a previewed occurrence: `created` is saved only with a change. */
  function find(id: Uuid): { task: Task; created?: { task: Task; events: TaskEvent[] } } | null {
    const stored = data.tasksById.get(id)
    if (stored) return { task: stored }
    const created = prepareOccurrence(id)
    return created ? { task: created.task, created } : null
  }

  /** Runs a domain action on a task, sends it, and offers « Annuler » when `undoLabel` is set. */
  function run(
    id: Uuid,
    action: (task: Task, ctx: ReturnType<typeof data.ctx>) => ActionResult,
    undoLabel?: string,
  ): ActionResult {
    const found = find(id)
    if (!found) return NOT_FOUND
    const before = found.task
    const result = action(before, data.ctx())
    if ('error' in result) return result
    if (found.created) dispatch('task.upsert', found.created)
    if (result.task === before && result.events.length === 0) return result
    dispatch('task.upsert', { task: result.task, events: result.events })
    if (undoLabel && result.events.length > 0) {
      pushUndo({ label: undoLabel, before, eventIds: result.events.map((e) => e.id) })
    }
    return result
  }

  function createTask(input: NewTaskInput): ActionResult {
    const result = domain.createTask(input, data.ctx())
    if (!('error' in result)) dispatch('task.upsert', result)
    return result
  }

  function duplicateTask(id: Uuid, opts?: { plannedDate?: ISODate | null; slot?: Slot }) {
    const source = find(id)?.task
    if (!source) return NOT_FOUND
    const result = domain.duplicateTask(source, data.ctx(), opts)
    if (!('error' in result)) dispatch('task.upsert', result)
    return result
  }

  function deleteTask(id: Uuid): ActionResult {
    const found = find(id)
    if (!found) return NOT_FOUND
    const before = found.task
    const result = domain.deleteTask(before, data.ctx())
    if ('error' in result) return result
    if (found.created) dispatch('task.upsert', found.created)
    const event = result.events[0]
    if (event) {
      dispatch('task.delete', { id, event })
      pushUndo({ label: 'Tâche mise à la corbeille', before, eventIds: [event.id] })
    }
    return result
  }

  function restoreTask(id: Uuid): ActionResult {
    const before = data.tasksById.get(id)
    if (!before) return NOT_FOUND
    const result = domain.restoreTask(before, data.ctx())
    if ('error' in result) return result
    const event = result.events[0]
    if (event) dispatch('task.restore', { id, event })
    return result
  }

  function purge(id: Uuid): void {
    dispatch('task.purge', { id })
  }

  /** The tasks of the trash, for « Vider la corbeille ». */
  function purgeAll(ids: readonly Uuid[]): void {
    for (const id of ids) purge(id)
  }

  function reorderInSlot(ordered: readonly Task[], movedId: Uuid, toIndex: number): void {
    for (const patch of domain.reorderSlot(ordered, movedId, toIndex)) applyRank(patch)
  }

  function reorderInPriority(ordered: readonly Task[], movedId: Uuid, toIndex: number): void {
    for (const patch of domain.reorderRanks(ordered, movedId, toIndex)) applyRank(patch)
  }

  /** « Revenir au classement automatique ». */
  function resetPriorityOrder(group: readonly Task[]): void {
    for (const patch of domain.resetGroupOrder(group)) applyRank(patch)
  }

  function applyRank(patch: { id: Uuid } & Partial<Pick<Task, 'slotRank' | 'priorityRank'>>): void {
    const found = find(patch.id)
    if (!found) return
    if (found.created) dispatch('task.upsert', found.created)
    dispatch('task.upsert', { task: { ...found.task, ...patch }, events: [] })
  }

  return {
    createTask,
    updateTask: (id: Uuid, patch: TaskPatch) =>
      run(
        id,
        (t, ctx) => domain.updateTask(t, patch, ctx),
        patch.status
          ? 'Statut modifié'
          : patch.plannedDate !== undefined
            ? 'Date modifiée'
            : undefined,
      ),
    completeTask: (id: Uuid, comment: string | null = null) =>
      run(id, (t, ctx) => domain.completeTask(t, ctx, comment), 'Tâche terminée'),
    reopenTask: (id: Uuid, opts: Parameters<typeof domain.reopenTask>[1]) =>
      run(id, (t, ctx) => domain.reopenTask(t, opts, ctx), 'Tâche rouverte'),
    followTask: (id: Uuid, opts: Parameters<typeof domain.followTask>[1]) =>
      run(id, (t, ctx) => domain.followTask(t, opts, ctx), 'Statut modifié'),
    logFollowUp: (id: Uuid, opts: Parameters<typeof domain.logFollowUp>[1]) =>
      run(id, (t, ctx) => domain.logFollowUp(t, opts, ctx)),
    postponeTask: (
      id: Uuid,
      target: { date: ISODate | null; slot: Slot },
      via: 'drag' | 'menu',
      comment: string | null = null,
      note: string | null = null,
    ) =>
      run(
        id,
        (t, ctx) => domain.postponeTask(t, target, via, ctx, comment),
        `${via === 'drag' ? 'Tâche déplacée' : 'Tâche reportée'}${note ? `. ${note}` : ''}`,
      ),
    duplicateTask,
    deleteTask,
    restoreTask,
    addComment: (id: Uuid, text: string) => run(id, (t, ctx) => domain.addComment(t, text, ctx)),
    addSubtask: (id: Uuid, title: string) => run(id, (t, ctx) => domain.addSubtask(t, title, ctx)),
    toggleSubtask: (id: Uuid, subtaskId: Uuid) =>
      run(id, (t, ctx) => domain.toggleSubtask(t, subtaskId, ctx)),
    removeSubtask: (id: Uuid, subtaskId: Uuid) =>
      run(id, (t, ctx) => domain.removeSubtask(t, subtaskId, ctx)),
    reorderInSlot,
    reorderInPriority,
    resetPriorityOrder,
    purge,
    purgeAll,
  }
}
