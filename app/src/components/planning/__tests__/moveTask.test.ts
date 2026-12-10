import type { Task } from '@oriane/domain'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { planMove, useMoveTask } from '../moveTask'

const actions = vi.hoisted(() => ({
  postponeTask: vi.fn(),
  reorderInSlot: vi.fn(),
}))
const push = vi.hoisted(() => vi.fn())
vi.mock('@/composables/useTaskActions', () => ({ useTaskActions: () => actions }))
vi.mock('@/stores/data', () => ({
  useDataStore: () => ({
    ctx: () => ({ today: '2026-12-10' }),
    calendar: { dayInfo: () => ({ kind: 'workday' }) },
  }),
}))
vi.mock('@/components/ui/useToasts', () => ({ useToasts: () => ({ push }) }))

const task = (id: string, o: Partial<Task> = {}) =>
  ({ id, title: id, status: 'todo', plannedDate: '2026-12-10', slot: 'morning', ...o }) as Task

beforeEach(() => {
  vi.clearAllMocks()
})

describe('planMove', () => {
  const here = { date: '2026-12-10', slot: 'morning' as const }

  it('réordonne dans la même demi-journée, sans report', () => {
    expect(planMove(here, { ...here, index: 2 }, 0)).toEqual({ kind: 'reorder', index: 2 })
    expect(planMove(here, { ...here, index: 0 }, 0)).toEqual({ kind: 'none' })
  })

  it('déplace vers une autre demi-journée, un autre jour ou « À planifier »', () => {
    expect(planMove(here, { date: '2026-12-10', slot: 'afternoon', index: 0 }, 0).kind).toBe('move')
    expect(planMove(here, { date: null, slot: 'none', index: 0 }, 0)).toEqual({
      kind: 'move',
      date: null,
      slot: 'none',
      index: 0,
    })
  })

  it('ne réordonne pas « À planifier », trié par date de création', () => {
    const panel = { date: null, slot: 'none' as const }
    expect(planMove(panel, { ...panel, index: 3 }, 0)).toEqual({ kind: 'none' })
  })
})

describe('useMoveTask', () => {
  it('reporte par glisser puis range la tâche à l’endroit visé', () => {
    const moved = task('a', { slot: 'afternoon' })
    actions.postponeTask.mockReturnValue({ task: moved, events: [] })
    const others = [task('b', { slot: 'afternoon' }), task('c', { slot: 'afternoon' })]
    const done = useMoveTask().move(
      task('a'),
      { date: '2026-12-10', slot: 'morning' },
      { date: '2026-12-10', slot: 'afternoon', index: 1 },
      { source: [task('a')], target: others },
    )
    expect(done).toBe(true)
    expect(actions.postponeTask).toHaveBeenCalledWith(
      'a',
      { date: '2026-12-10', slot: 'afternoon' },
      'drag',
      null,
      null,
    )
    expect(actions.reorderInSlot).toHaveBeenCalledWith([...others, moved], 'a', 1)
  })

  it('signale dans le bandeau un dépôt après la date limite, sans le bloquer', () => {
    actions.postponeTask.mockReturnValue({ task: task('a'), events: [] })
    useMoveTask().move(
      task('a', { dueDate: '2026-12-14' }),
      { date: '2026-12-10', slot: 'morning' },
      { date: '2026-12-15', slot: 'morning', index: 0 },
      { source: [], target: [] },
    )
    expect(actions.postponeTask).toHaveBeenCalledWith(
      'a',
      { date: '2026-12-15', slot: 'morning' },
      'drag',
      null,
      expect.stringContaining('après la date limite'),
    )
  })

  it('ne range pas quand la tâche va en fin de liste', () => {
    actions.postponeTask.mockReturnValue({ task: task('a'), events: [] })
    useMoveTask().move(
      task('a'),
      { date: '2026-12-10', slot: 'morning' },
      { date: '2026-12-11', slot: 'morning', index: 0 },
      { source: [], target: [] },
    )
    expect(actions.reorderInSlot).not.toHaveBeenCalled()
  })

  it('affiche le refus du domaine dans le bandeau', () => {
    actions.postponeTask.mockReturnValue({ error: 'follow_requires_date' })
    const done = useMoveTask().move(
      task('a', { status: 'follow' }),
      { date: '2026-12-10', slot: 'morning' },
      { date: null, slot: 'none', index: 0 },
      { source: [], target: [] },
    )
    expect(done).toBe(false)
    expect(push).toHaveBeenCalledWith({
      message: "Un suivi a besoin d'une date prévue.",
      actionLabel: 'Fermer',
    })
  })

  it('réordonne sur place sans report', () => {
    const list = [task('a'), task('b')]
    useMoveTask().move(
      list[0] as Task,
      { date: '2026-12-10', slot: 'morning' },
      { date: '2026-12-10', slot: 'morning', index: 1 },
      { source: list, target: list },
    )
    expect(actions.postponeTask).not.toHaveBeenCalled()
    expect(actions.reorderInSlot).toHaveBeenCalledWith(list, 'a', 1)
  })

  it('monte et descend dans la demi-journée, sans sortir de la liste', () => {
    const list = [task('a'), task('b'), task('c')]
    const { shift } = useMoveTask()
    expect(shift(list, 'b', -1)).toBe(true)
    expect(actions.reorderInSlot).toHaveBeenLastCalledWith(list, 'b', 0)
    expect(shift(list, 'c', 1)).toBe(false)
    expect(shift(list, 'a', -1)).toBe(false)
    expect(shift(list, 'z', 1)).toBe(false)
  })
})
