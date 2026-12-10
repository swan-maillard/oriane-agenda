import type {
  Absence,
  Category,
  Command,
  MessageTemplate,
  Recurrence,
  ResourceLink,
  Settings,
  Task,
  TaskEvent,
} from '@oriane/domain'

/**
 * The lists a command can change. Lists are replaced, never changed in place: the data store
 * keeps them shallow and the domain caches per list (search) by identity.
 */
export interface DataState {
  tasks: Task[]
  events: TaskEvent[]
  categories: Category[]
  recurrences: Recurrence[]
  absences: Absence[]
  resources: ResourceLink[]
  templates: MessageTemplate[]
  settings: Settings
}

type Keyed = { id: string }

function upserted<T extends Keyed>(list: readonly T[], item: T): T[] {
  const at = list.findIndex((x) => x.id === item.id)
  if (at < 0) return [...list, item]
  const out = list.slice()
  out[at] = item
  return out
}

function removed<T extends Keyed>(list: T[], id: string): T[] {
  return list.some((x) => x.id === id) ? list.filter((x) => x.id !== id) : list
}

/** History is append-only: an event already there (same id) is not added twice. */
function addEvents(state: DataState, events: readonly TaskEvent[]): void {
  if (events.length === 0) return
  const known = new Set(state.events.map((e) => e.id))
  const fresh = events.filter((e) => !known.has(e.id))
  if (fresh.length > 0) state.events = [...state.events, ...fresh]
}

function patchTask(state: DataState, id: string, patch: Partial<Task>): void {
  const task = state.tasks.find((t) => t.id === id)
  if (task) state.tasks = upserted(state.tasks, { ...task, ...patch })
}

/** Applies a command to the state in memory (the data-model command list). */
export function applyCommand(state: DataState, cmd: Command): void {
  switch (cmd.type) {
    case 'task.upsert':
      state.tasks = upserted(state.tasks, cmd.payload.task)
      return addEvents(state, cmd.payload.events)
    case 'task.delete':
      patchTask(state, cmd.payload.id, {
        deletedAt: cmd.payload.event.at,
        updatedAt: cmd.payload.event.at,
      })
      return addEvents(state, [cmd.payload.event])
    case 'task.restore':
      patchTask(state, cmd.payload.id, { deletedAt: null, updatedAt: cmd.payload.event.at })
      return addEvents(state, [cmd.payload.event])
    case 'task.purge': {
      state.tasks = removed(state.tasks, cmd.payload.id)
      const kept = state.events.filter((e) => e.taskId !== cmd.payload.id)
      if (kept.length !== state.events.length) state.events = kept
      return
    }
    case 'event.undo': {
      const ids = new Set(cmd.payload.eventIds)
      if (!state.events.some((e) => ids.has(e.id) && !e.undone)) return
      state.events = state.events.map((e) =>
        ids.has(e.id) && !e.undone ? { ...e, undone: true } : e,
      )
      return
    }
    case 'category.upsert':
      state.categories = upserted(state.categories, cmd.payload.category)
      return
    case 'category.delete': {
      const id = cmd.payload.id
      if (state.tasks.some((t) => t.categoryId === id)) {
        state.tasks = state.tasks.map((t) => (t.categoryId === id ? { ...t, categoryId: null } : t))
      }
      state.categories = removed(state.categories, id)
      return
    }
    case 'category.reorder': {
      const position = new Map(cmd.payload.ids.map((id, i) => [id, i]))
      state.categories = state.categories.map((c) => {
        const p = position.get(c.id)
        return p === undefined ? c : { ...c, position: p }
      })
      return
    }
    case 'recurrence.upsert':
      state.recurrences = upserted(state.recurrences, cmd.payload.recurrence)
      return
    case 'recurrence.delete':
      state.recurrences = removed(state.recurrences, cmd.payload.id)
      return
    case 'absence.upsert':
      state.absences = upserted(state.absences, cmd.payload.absence)
      return
    case 'absence.delete':
      state.absences = removed(state.absences, cmd.payload.id)
      return
    case 'resource.upsert':
      state.resources = upserted(state.resources, cmd.payload.resource)
      return
    case 'resource.delete':
      state.resources = removed(state.resources, cmd.payload.id)
      return
    case 'template.upsert':
      state.templates = upserted(state.templates, cmd.payload.template)
      return
    case 'template.delete':
      state.templates = removed(state.templates, cmd.payload.id)
      return
    case 'settings.set':
      Object.assign(state.settings, cmd.payload.settings)
  }
}
