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

/** The lists a command can change; the data store hands over its reactive arrays. */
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

function upsertIn<T extends Keyed>(list: T[], item: T): void {
  const at = list.findIndex((x) => x.id === item.id)
  if (at < 0) list.push(item)
  else list[at] = item
}

function removeIn<T extends Keyed>(list: T[], id: string): void {
  const at = list.findIndex((x) => x.id === id)
  if (at >= 0) list.splice(at, 1)
}

/** History is append-only: an event already there (same id) is not added twice. */
function addEvents(state: DataState, events: readonly TaskEvent[]): void {
  const known = new Set(state.events.map((e) => e.id))
  for (const e of events) if (!known.has(e.id)) state.events.push(e)
}

function patchTask(state: DataState, id: string, patch: Partial<Task>): void {
  const task = state.tasks.find((t) => t.id === id)
  if (task) upsertIn(state.tasks, { ...task, ...patch })
}

/** Applies a command to the state in memory (the data-model command list). */
export function applyCommand(state: DataState, cmd: Command): void {
  switch (cmd.type) {
    case 'task.upsert':
      upsertIn(state.tasks, cmd.payload.task)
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
      removeIn(state.tasks, cmd.payload.id)
      const kept = state.events.filter((e) => e.taskId !== cmd.payload.id)
      if (kept.length !== state.events.length) state.events.splice(0, Infinity, ...kept)
      return
    }
    case 'event.undo': {
      const ids = new Set(cmd.payload.eventIds)
      state.events.forEach((e, i) => {
        if (ids.has(e.id) && !e.undone) state.events[i] = { ...e, undone: true }
      })
      return
    }
    case 'category.upsert':
      return upsertIn(state.categories, cmd.payload.category)
    case 'category.delete': {
      const id = cmd.payload.id
      for (const t of state.tasks.filter((x) => x.categoryId === id)) {
        patchTask(state, t.id, { categoryId: null })
      }
      return removeIn(state.categories, id)
    }
    case 'category.reorder':
      return cmd.payload.ids.forEach((id, position) => {
        const c = state.categories.find((x) => x.id === id)
        if (c) upsertIn(state.categories, { ...c, position })
      })
    case 'recurrence.upsert':
      return upsertIn(state.recurrences, cmd.payload.recurrence)
    case 'recurrence.delete':
      return removeIn(state.recurrences, cmd.payload.id)
    case 'absence.upsert':
      return upsertIn(state.absences, cmd.payload.absence)
    case 'absence.delete':
      return removeIn(state.absences, cmd.payload.id)
    case 'resource.upsert':
      return upsertIn(state.resources, cmd.payload.resource)
    case 'resource.delete':
      return removeIn(state.resources, cmd.payload.id)
    case 'template.upsert':
      return upsertIn(state.templates, cmd.payload.template)
    case 'template.delete':
      return removeIn(state.templates, cmd.payload.id)
    case 'settings.set':
      Object.assign(state.settings, cmd.payload.settings)
  }
}
