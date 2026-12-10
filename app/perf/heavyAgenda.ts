import {
  addDays,
  createWorkCalendar,
  defaultSettings,
  occurrenceId,
  occurrencesBetween,
  PALETTE_KEYS,
  type Category,
  type MessageTemplate,
  type Priority,
  type Recurrence,
  type ResourceLink,
  type Slot,
  type Task,
  type TaskEvent,
  type TaskEventType,
} from '@oriane/domain'

/** About one year of use, deterministic: same seed, same file. Never the real seed data. */
export interface HeavyOptions {
  seed?: number
  tasks?: number
  categories?: number
  from?: string
  to?: string
}

function rng(seed: number): () => number {
  let s = seed >>> 0
  return () => {
    s = (s + 0x6d2b79f5) >>> 0
    let t = s
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const WORDS = (
  'relancer vérifier préparer envoyer dossier étudiant master licence jury salle convention ' +
  'stage rectorat budget commande facture planning examen inscription soutenance réunion ' +
  'conseil doctorat école doctorale emploi du temps maquette attestation bourse mobilité'
).split(' ')

export function heavyAgenda(opts: HeavyOptions = {}) {
  const random = rng(opts.seed ?? 42)
  const pick = <T>(list: readonly T[]): T => list[Math.floor(random() * list.length)] as T
  const uuid = (): string => {
    const h = Array.from({ length: 32 }, () => Math.floor(random() * 16).toString(16))
    h[12] = '4'
    h[16] = '8'
    const s = h.join('')
    return `${s.slice(0, 8)}-${s.slice(8, 12)}-${s.slice(12, 16)}-${s.slice(16, 20)}-${s.slice(20)}`
  }
  const words = (n: number): string => Array.from({ length: n }, () => pick(WORDS)).join(' ')
  const title = (): string => {
    const t = words(3 + Math.floor(random() * 5))
    return t.charAt(0).toUpperCase() + t.slice(1)
  }
  const from = opts.from ?? '2025-12-01'
  const to = opts.to ?? '2027-01-31'
  const spanDays = Math.round((Date.parse(to) - Date.parse(from)) / 86_400_000)
  const dayAt = (d: number): string => addDays(from, d)
  const at = (day: string, hour = 9): string =>
    `${day}T${String(hour).padStart(2, '0')}:${String(Math.floor(random() * 60)).padStart(2, '0')}:00.000Z`

  const categories: Category[] = Array.from({ length: opts.categories ?? 30 }, (_, i) => ({
    id: uuid(),
    name: `${words(2)} ${i + 1}`,
    color: PALETTE_KEYS[i % PALETTE_KEYS.length]!,
    position: i,
    updatedAt: at(from),
  }))
  const resources: ResourceLink[] = Array.from({ length: 60 }, (_, i) => ({
    id: uuid(),
    name: title(),
    url: `https://intranet.example.org/${i}`,
    categoryId: pick(categories).id,
    description: words(8),
    favorite: random() < 0.2,
    position: i,
    updatedAt: at(from),
  }))
  const templates: MessageTemplate[] = Array.from({ length: 25 }, (_, i) => ({
    id: uuid(),
    title: title(),
    subject: words(4),
    body: words(60),
    categoryId: pick(categories).id,
    favorite: random() < 0.2,
    position: i,
    updatedAt: at(from),
  }))
  const slots: Slot[] = ['morning', 'afternoon', 'none']
  const priorities: Priority[] = ['urgent', 'moderate', 'moderate', 'low']
  const recurrences: Recurrence[] = Array.from({ length: 10 }, (_, i) => ({
    id: uuid(),
    template: {
      title: `Récurrente ${i + 1} : ${words(3)}`,
      description: words(10),
      priority: pick(priorities),
      categoryId: pick(categories).id,
      slot: pick(slots),
      subtasks: [],
    },
    frequency: (['weekly', 'biweekly', 'monthly', 'weekdays', 'workdays'] as const)[i % 5]!,
    weekdays: [1 + (i % 5)],
    monthDay: i % 5 === 2 ? 1 + i : null,
    startDate: from,
    endDate: null,
    nonWorkingRule: 'postpone',
    pausedFrom: null,
    pausedUntil: null,
    createdAt: at(from),
    updatedAt: at(from),
  }))

  const tasks: Task[] = []
  const events: TaskEvent[] = []
  const event = (task: Task, type: TaskEventType, when: string, comment: string | null = null) =>
    events.push({
      id: uuid(),
      taskId: task.id,
      type,
      at: when,
      data: { titleAtEvent: task.title },
      comment,
      undone: false,
    })
  const today = '2026-12-10'
  const addTask = (base: Partial<Task> & { plannedDate: string | null }): void => {
    const planned = base.plannedDate
    const created = at(planned && planned < today ? addDays(planned, -3) : addDays(today, -10), 8)
    const past = planned !== null && planned < today
    const status = past ? (random() < 0.9 ? 'done' : 'follow') : random() < 0.15 ? 'follow' : 'todo'
    const task: Task = {
      id: uuid(),
      title: title(),
      status,
      priority: pick(priorities),
      categoryId: random() < 0.85 ? pick(categories).id : null,
      slot: pick(slots),
      dueDate: random() < 0.3 && planned ? addDays(planned, Math.floor(random() * 10)) : null,
      description: random() < 0.5 ? words(20 + Math.floor(random() * 40)) : '',
      subtasks: Array.from({ length: random() < 0.3 ? 1 + Math.floor(random() * 5) : 0 }, () => ({
        id: uuid(),
        title: words(4),
        done: random() < 0.5,
      })),
      recurrenceId: null,
      occurrenceDate: null,
      slotRank: Math.floor(random() * 10),
      priorityRank: null,
      createdAt: created,
      completedAt: status === 'done' ? at(planned!, 15) : null,
      deletedAt: null,
      updatedAt: status === 'done' ? at(planned!, 15) : created,
      ...base,
    }
    tasks.push(task)
    event(task, 'created', created)
    const extra = Math.floor(random() * 4)
    for (let i = 0; i < extra; i++) {
      const type = pick<TaskEventType>(['comment', 'postponed', 'priority_changed', 'comment'])
      event(task, type, created, type === 'comment' ? words(15) : null)
    }
    if (task.status === 'follow') event(task, 'follow_started', created)
    if (task.completedAt) event(task, 'completed', task.completedAt)
  }

  const cal = createWorkCalendar(defaultSettings, [])
  for (const rule of recurrences) {
    for (const occ of occurrencesBetween(rule, from, today, cal)) {
      addTask({
        id: occurrenceId(rule.id, occ.occurrenceDate),
        title: rule.template.title,
        recurrenceId: rule.id,
        occurrenceDate: occ.occurrenceDate,
        plannedDate: occ.plannedDate,
        slot: rule.template.slot,
      })
    }
  }
  const count = opts.tasks ?? 3000
  while (tasks.length < count) {
    const r = random()
    addTask({ plannedDate: r < 0.1 ? null : dayAt(Math.floor(random() * spanDays)) })
  }

  return {
    version: 1,
    savedAt: new Date().toISOString(),
    tasks,
    events,
    categories,
    recurrences,
    absences: [],
    resources,
    templates,
    settings: { ...defaultSettings, startView: 'week' as const },
  }
}
