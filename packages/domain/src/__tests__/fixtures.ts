import { createWorkCalendar, type WorkCalendar } from '../calendar'
import { defaultSettings } from '../model'
import type {
  Absence,
  ActionContext,
  ActionResult,
  Category,
  Recurrence,
  Task,
  TaskEvent,
} from '../model'

/** Thursday 10 December 2026, 10:00 in Paris. */
export const NOW = new Date('2026-12-10T09:00:00Z')
export const TODAY = '2026-12-10'

export function makeCal(
  absences: Absence[] = [],
  settings: Partial<typeof defaultSettings> = {},
): WorkCalendar {
  return createWorkCalendar({ ...defaultSettings, ...settings }, absences)
}

let seq = 0
export function task(overrides: Partial<Task> = {}): Task {
  seq += 1
  return {
    id: `t${seq}`,
    title: `Tâche ${seq}`,
    status: 'todo',
    priority: 'moderate',
    categoryId: null,
    plannedDate: null,
    slot: 'none',
    dueDate: null,
    description: '',
    subtasks: [],
    recurrenceId: null,
    occurrenceDate: null,
    slotRank: 0,
    priorityRank: null,
    createdAt: `2026-12-01T08:00:${String(seq % 60).padStart(2, '0')}.000Z`,
    completedAt: null,
    deletedAt: null,
    updatedAt: '2026-12-01T08:00:00.000Z',
    ...overrides,
  }
}

export const categories: Category[] = [
  { id: 'cat-exam', name: 'Examens et notes', color: 'lilas', position: 1, updatedAt: '' },
  {
    id: 'cat-stage',
    name: 'Stages et conventions',
    color: 'vert-pomme',
    position: 0,
    updatedAt: '',
  },
]

export function makeCtx(now: Date = NOW, today: string = TODAY): ActionContext {
  let n = 0
  return { now, today, newId: () => `id-${++n}`, categories }
}

export function ok(result: ActionResult): { task: Task; events: TaskEvent[] } {
  if ('error' in result) throw new Error(`unexpected error ${result.error}`)
  return result
}

export function leave(
  startDate: string,
  endDate: string,
  kind: Absence['kind'] = 'leave',
): Absence {
  return { id: `abs-${startDate}`, kind, startDate, endDate, label: 'Congés', updatedAt: '' }
}

export function rule(overrides: Partial<Recurrence> = {}): Recurrence {
  return {
    id: '7d444840-9dc0-11d1-b245-5ffdce74fad2',
    template: {
      title: 'Tableau de suivi',
      description: '',
      priority: 'moderate',
      categoryId: null,
      slot: 'morning',
      subtasks: [],
    },
    frequency: 'weekly',
    weekdays: [1],
    monthDay: null,
    startDate: '2027-01-11',
    endDate: null,
    nonWorkingRule: 'postpone',
    pausedFrom: null,
    pausedUntil: null,
    createdAt: '2026-12-01T08:00:00.000Z',
    updatedAt: '2026-12-01T08:00:00.000Z',
    ...overrides,
  }
}

export function event(
  overrides: Partial<TaskEvent> & Pick<TaskEvent, 'taskId' | 'type' | 'at'>,
): TaskEvent {
  seq += 1
  return { id: `e${seq}`, data: {}, comment: null, undone: false, ...overrides }
}
