import { describe, expect, it } from 'vitest'
import { lateAt, reviewShortcutVisible, weekReview } from '../review'
import { event, makeCal, task, TODAY } from './fixtures'

const WEEK = '2026-12-07'

describe('§7.13 / §12.10 weekly review counters', () => {
  const a = task({ id: 'A', status: 'done', completedAt: '2026-12-09T10:00:00Z' })
  const b = task({ id: 'B', status: 'follow', plannedDate: '2026-12-15' })
  const c = task({ id: 'C', plannedDate: '2026-12-16' })
  const d = task({ id: 'D', plannedDate: '2026-12-17' })
  const events = [
    event({ taskId: 'A', type: 'completed', at: '2026-12-07T09:00:00Z' }),
    event({ taskId: 'A', type: 'reopened', at: '2026-12-08T09:00:00Z' }),
    event({ taskId: 'A', type: 'completed', at: '2026-12-09T10:00:00Z' }),
    event({
      taskId: 'B',
      type: 'reminder_done',
      at: '2026-12-07T10:00:00Z',
      data: { from: { plannedDate: '2026-12-07' }, to: { plannedDate: '2026-12-09' } },
    }),
    event({ taskId: 'B', type: 'reminder_done', at: '2026-12-09T10:00:00Z' }),
    event({ taskId: 'B', type: 'check_done', at: '2026-12-10T08:00:00Z' }),
    event({ taskId: 'C', type: 'postponed', at: '2026-12-07T11:00:00Z' }),
    event({ taskId: 'C', type: 'postponed', at: '2026-12-08T11:00:00Z' }),
    event({
      taskId: 'D',
      type: 'planned_changed',
      at: '2026-12-08T12:00:00Z',
      data: { from: { plannedDate: null }, to: { plannedDate: '2026-12-09' } },
    }),
    event({
      taskId: 'D',
      type: 'planned_changed',
      at: '2026-12-08T12:00:00Z',
      data: { from: { plannedDate: '2026-12-09' }, to: { plannedDate: '2026-12-09' } },
    }),
    event({ taskId: 'E', type: 'completed', at: '2026-12-08T12:00:00Z', undone: true }),
    event({ taskId: 'F', type: 'completed', at: '2026-12-06T23:30:00Z' }),
    event({ taskId: 'G', type: 'completed', at: '2026-12-13T23:30:00Z' }),
  ]

  it('§12.10 a task completed, reopened and completed again in one week counts once', () => {
    expect(weekReview(WEEK, events, [a], TODAY).completed).toEqual(['A', 'F'])
  })

  it('§7.13 every reminder and check counts as a follow-up action', () => {
    expect(weekReview(WEEK, events, [], TODAY).followUps.map((e) => e.taskId)).toEqual([
      'B',
      'B',
      'B',
    ])
  })

  it('§7.13 a task postponed twice counts once; a reminder or a first planning is not a report', () => {
    expect(weekReview(WEEK, events, [], TODAY).postponed).toEqual(['C'])
    const replanned = event({
      taskId: 'D',
      type: 'planned_changed',
      at: '2026-12-09T12:00:00Z',
      data: { from: { plannedDate: '2026-12-09' }, to: { plannedDate: '2026-12-11' } },
    })
    expect(weekReview(WEEK, [...events, replanned], [], TODAY).postponed).toEqual(['C', 'D'])
  })

  it('counts events by their Paris date and ignores undone ones', () => {
    const r = weekReview('2026-12-09', events, [], TODAY)
    expect(r.weekStart).toBe(WEEK)
    expect(r.completed).not.toContain('E')
    expect(r.completed).not.toContain('G')
  })

  it('§12.10 the current week counts tasks late now (planned or due date past)', () => {
    const tasks = [
      task({ id: 'p', plannedDate: '2026-12-09' }),
      task({ id: 'q', dueDate: '2026-12-01' }),
      task({ id: 'ok', plannedDate: TODAY }),
      b,
      c,
      d,
    ]
    expect(weekReview(WEEK, [], tasks, TODAY).late).toEqual(['p', 'q'])
    expect(weekReview('2026-12-14', [], tasks, TODAY).late).toEqual([])
  })
})

describe('§9.17 / §12.10 late tasks of a closed week, as at its closure', () => {
  const asOf = '2026-12-06'
  const created = '2026-11-25T08:00:00Z'
  const tasks = [
    task({
      id: 'L',
      plannedDate: '2026-12-02',
      status: 'done',
      completedAt: '2026-12-08T09:00:00Z',
      createdAt: created,
    }),
    task({ id: 'M', plannedDate: '2026-12-15', createdAt: created }),
    task({ id: 'N', plannedDate: '2026-12-01', createdAt: '2026-12-08T09:00:00Z' }),
    task({
      id: 'P',
      plannedDate: '2026-12-01',
      deletedAt: '2026-12-05T09:00:00Z',
      createdAt: created,
    }),
    task({ id: 'Q', dueDate: '2026-12-05', createdAt: created }),
    task({ id: 'R', plannedDate: '2026-12-08', createdAt: created }),
  ]
  const events = [
    event({
      taskId: 'L',
      type: 'completed',
      at: '2026-12-08T09:00:00Z',
      data: { from: { status: 'todo' }, to: { status: 'done' } },
    }),
    event({
      taskId: 'M',
      type: 'postponed',
      at: '2026-12-08T09:00:00Z',
      data: {
        from: { plannedDate: '2026-12-04', slot: 'none' },
        to: { plannedDate: '2026-12-15', slot: 'none' },
      },
    }),
    event({
      taskId: 'P',
      type: 'deleted',
      at: '2026-12-05T09:00:00Z',
      data: { from: { deletedAt: null } },
    }),
    event({
      taskId: 'Q',
      type: 'completed',
      at: '2026-12-08T09:00:00Z',
      undone: true,
      data: { from: { status: 'done' } },
    }),
    event({ taskId: 'R', type: 'comment', at: '2026-12-08T09:00:00Z' }),
  ]

  it('rebuilds the state at the end of the week by undoing later events', () => {
    expect(lateAt(tasks, events, asOf)).toEqual(['L', 'M', 'Q'])
  })

  it('weekReview of a closed week uses that reconstruction, not the current state', () => {
    expect(weekReview('2026-11-30', events, tasks, TODAY).late).toEqual(['L', 'M', 'Q'])
  })
})

describe('§7.13 / §12.11 Friday review shortcut', () => {
  const cal = makeCal()

  it('appears on Friday from the set hour (Paris time) only', () => {
    expect(reviewShortcutVisible(new Date('2026-12-11T13:59:00Z'), cal, 15)).toBe(false)
    expect(reviewShortcutVisible(new Date('2026-12-11T14:00:00Z'), cal, 15)).toBe(true)
    expect(reviewShortcutVisible(new Date('2026-12-10T16:00:00Z'), cal, 15)).toBe(false)
    expect(reviewShortcutVisible(new Date('2026-12-11T10:00:00Z'), cal, 11)).toBe(true)
  })

  it('moves to the last workday when Friday is off (setting or holiday)', () => {
    const fourDays = makeCal([], { workdays: [1, 2, 3, 4] })
    expect(reviewShortcutVisible(new Date('2026-12-10T14:30:00Z'), fourDays, 15)).toBe(true)
    expect(reviewShortcutVisible(new Date('2026-12-24T14:30:00Z'), cal, 15)).toBe(true)
  })
})
