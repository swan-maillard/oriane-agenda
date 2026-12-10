/** Calendar date `YYYY-MM-DD`, no time zone. */
export type ISODate = string
/** Instant, ISO 8601 in UTC. */
export type ISOInstant = string
export type Uuid = string

export type TaskStatus = 'todo' | 'follow' | 'done'
export type Priority = 'urgent' | 'moderate' | 'low'
export type Slot = 'morning' | 'afternoon' | 'none'

export interface Subtask {
  id: Uuid
  title: string
  done: boolean
}

export interface Task {
  id: Uuid
  title: string
  status: TaskStatus
  priority: Priority
  categoryId: Uuid | null
  plannedDate: ISODate | null
  slot: Slot
  dueDate: ISODate | null
  description: string
  subtasks: Subtask[]
  recurrenceId: Uuid | null
  occurrenceDate: ISODate | null
  slotRank: number
  priorityRank: number | null
  createdAt: ISOInstant
  completedAt: ISOInstant | null
  deletedAt: ISOInstant | null
  updatedAt: ISOInstant
}

export type TaskEventType =
  | 'created'
  | 'status_changed'
  | 'planned_changed'
  | 'postponed'
  | 'due_changed'
  | 'priority_changed'
  | 'category_changed'
  | 'title_changed'
  | 'follow_started'
  | 'reminder_done'
  | 'check_done'
  | 'completed'
  | 'reopened'
  | 'comment'
  | 'deleted'
  | 'restored'
  | 'duplicated_from'

export interface TaskEvent {
  id: Uuid
  taskId: Uuid
  type: TaskEventType
  at: ISOInstant
  /** `{ from, to }` for a change, details otherwise; plus `titleAtEvent`, `categoryNameAtEvent`. */
  data: Record<string, unknown>
  comment: string | null
  undone: boolean
}

export const PALETTE_KEYS = [
  'rose-petale',
  'rose-bonbon',
  'lilas',
  'bleu-ciel',
  'bleu-glacier',
  'vert-menthe',
  'vert-pomme',
  'jaune-vanille',
  'orange-abricot',
] as const
export type PaletteKey = (typeof PALETTE_KEYS)[number]

export interface Category {
  id: Uuid
  name: string
  color: PaletteKey
  position: number
  updatedAt: ISOInstant
}

export type Frequency = 'workdays' | 'weekly' | 'biweekly' | 'monthly' | 'weekdays'

export interface RecurrenceTemplate {
  title: string
  description: string
  priority: Priority
  categoryId: Uuid | null
  slot: Slot
  subtasks: Subtask[]
}

export interface Recurrence {
  id: Uuid
  template: RecurrenceTemplate
  frequency: Frequency
  /** 1 = Monday … 7 = Sunday. */
  weekdays: number[]
  monthDay: number | null
  startDate: ISODate
  endDate: ISODate | null
  nonWorkingRule: 'postpone' | 'skip'
  pausedFrom: ISODate | null
  pausedUntil: ISODate | null
  createdAt: ISOInstant
  updatedAt: ISOInstant
}

export interface Absence {
  id: Uuid
  kind: 'leave' | 'absence'
  startDate: ISODate
  endDate: ISODate
  label: string
  updatedAt: ISOInstant
}

export interface ResourceLink {
  id: Uuid
  name: string
  url: string
  categoryId: Uuid | null
  description: string
  favorite: boolean
  position: number
  updatedAt: ISOInstant
}

export interface MessageTemplate {
  id: Uuid
  title: string
  subject: string
  body: string
  categoryId: Uuid | null
  favorite: boolean
  position: number
  updatedAt: ISOInstant
}

export type ColorMode = 'category' | 'priority' | 'status'

export interface Settings {
  colorMode: ColorMode
  palette: 'pastel'
  density: 'normal' | 'compact'
  startView: 'week' | 'vertical' | 'day' | 'month'
  workdays: number[]
  extraHolidays: ISODate[]
  removedHolidays: ISODate[]
  fridayReviewHour: number
  sidebarCollapsed: boolean
  collapsedSlots: Slot[]
  /** Minutes without activity before the PIN lock; `0` turns it off. */
  autoLockMinutes: number
  /** `folder: null` = the default backup folder. */
  backup: { folder: string | null; keep: number }
}

export const defaultSettings: Settings = {
  colorMode: 'category',
  palette: 'pastel',
  density: 'normal',
  startView: 'week',
  workdays: [1, 2, 3, 4, 5],
  extraHolidays: [],
  removedHolidays: [],
  fridayReviewHour: 15,
  sidebarCollapsed: false,
  collapsedSlots: [],
  autoLockMinutes: 15,
  backup: { folder: null, keep: 14 },
}

export type Command =
  | { type: 'task.upsert'; payload: { task: Task; events: TaskEvent[] } }
  | { type: 'task.delete'; payload: { id: Uuid; event: TaskEvent } }
  | { type: 'task.restore'; payload: { id: Uuid; event: TaskEvent } }
  | { type: 'task.purge'; payload: { id: Uuid } }
  | { type: 'event.undo'; payload: { eventIds: Uuid[] } }
  | { type: 'category.upsert'; payload: { category: Category } }
  | { type: 'category.delete'; payload: { id: Uuid } }
  | { type: 'category.reorder'; payload: { ids: Uuid[] } }
  | { type: 'recurrence.upsert'; payload: { recurrence: Recurrence } }
  | { type: 'recurrence.delete'; payload: { id: Uuid } }
  | { type: 'absence.upsert'; payload: { absence: Absence } }
  | { type: 'absence.delete'; payload: { id: Uuid } }
  | { type: 'resource.upsert'; payload: { resource: ResourceLink } }
  | { type: 'resource.delete'; payload: { id: Uuid } }
  | { type: 'template.upsert'; payload: { template: MessageTemplate } }
  | { type: 'template.delete'; payload: { id: Uuid } }
  | { type: 'settings.set'; payload: { settings: Partial<Settings> } }

/** A command with its id and time. */
export type CommandEnvelope = Command & { id: Uuid; at: ISOInstant }

/** Context passed to every action: the clock and the id factory are explicit. */
export interface ActionContext {
  now: Date
  today: ISODate
  newId(): Uuid
  categories?: readonly Category[]
}

export type ActionResult = { task: Task; events: TaskEvent[] } | { error: string }
