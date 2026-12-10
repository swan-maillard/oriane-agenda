import { describe, expect, it } from 'vitest'
import {
  completeTask,
  createTask,
  followTask,
  logFollowUp,
  postponeTask,
  quickPostponeOptions,
  reopenTask,
  updateTask,
} from '../actions'
import { displayDate } from '../task-state'
import { makeCal, makeCtx, NOW, ok, task, TODAY } from './fixtures'

const cal = makeCal()

describe('§3.3 quick create', () => {
  it('applies the defaults: to do, moderate, no slot, no category, no date', () => {
    const { task: t, events } = ok(createTask({ title: '  Relancer les enseignants ' }, makeCtx()))
    expect(t).toMatchObject({
      id: 'id-1',
      title: 'Relancer les enseignants',
      status: 'todo',
      priority: 'moderate',
      slot: 'none',
      categoryId: null,
      plannedDate: null,
      dueDate: null,
      priorityRank: null,
      createdAt: NOW.toISOString(),
      completedAt: null,
    })
    expect(t.slotRank).toBe(NOW.getTime())
    expect(events.map((e) => e.type)).toEqual(['created'])
    expect(events[0]?.data).toMatchObject({
      titleAtEvent: 'Relancer les enseignants',
      categoryNameAtEvent: null,
    })
  })

  it('refuses an empty or too long title, and a done status', () => {
    expect(createTask({ title: '   ' }, makeCtx())).toEqual({ error: 'title_required' })
    expect(createTask({ title: 'x'.repeat(201) }, makeCtx())).toEqual({ error: 'title_too_long' })
    expect(createTask({ title: 'x', status: 'done' }, makeCtx())).toEqual({
      error: 'invalid_status',
    })
  })

  it('§9.2 a follow-up cannot be created without a date', () => {
    expect(createTask({ title: 'Suivi', status: 'follow' }, makeCtx())).toEqual({
      error: 'follow_requires_date',
    })
  })

  it('a follow-up created with a date logs created and follow_started, with the category name', () => {
    const r = ok(
      createTask(
        {
          title: 'Suivi',
          status: 'follow',
          plannedDate: '2026-12-21',
          slot: 'morning',
          categoryId: 'cat-exam',
          comment: ' envoyé ',
        },
        makeCtx(),
      ),
    )
    expect(r.events.map((e) => e.type)).toEqual(['created', 'follow_started'])
    expect(r.events[0]?.comment).toBe('envoyé')
    expect(r.events[1]?.data).toMatchObject({
      to: { status: 'follow', plannedDate: '2026-12-21' },
      categoryNameAtEvent: 'Examens et notes',
    })
  })
})

describe('§4.3 transitions (and no automatic change)', () => {
  it('À faire → Suivi with « Suivre » and a date, keeping name, category, priority (§4.4)', () => {
    const t = task({
      priority: 'urgent',
      categoryId: 'cat-exam',
      description: 'd',
      dueDate: '2026-12-23',
    })
    expect(followTask(t, { date: null }, makeCtx())).toEqual({ error: 'follow_requires_date' })
    const r = ok(
      followTask(t, { date: '2026-12-21', slot: 'morning', comment: 'demande envoyée' }, makeCtx()),
    )
    expect(r.task).toMatchObject({
      status: 'follow',
      plannedDate: '2026-12-21',
      slot: 'morning',
      priority: 'urgent',
      categoryId: 'cat-exam',
      description: 'd',
      dueDate: '2026-12-23',
      title: t.title,
    })
    expect(r.events[0]).toMatchObject({
      type: 'follow_started',
      comment: 'demande envoyée',
      data: { from: { status: 'todo' }, to: { status: 'follow' } },
    })
    expect(ok(followTask(task({ slot: 'afternoon' }), { date: TODAY }, makeCtx())).task.slot).toBe(
      'afternoon',
    )
  })

  it('À faire → Terminée and Suivi → Terminée with the check box (§4.6)', () => {
    for (const status of ['todo', 'follow'] as const) {
      const r = ok(completeTask(task({ status, plannedDate: TODAY }), makeCtx()))
      expect(r.task.status).toBe('done')
      expect(r.task.completedAt).toBe(NOW.toISOString())
      expect(r.events[0]).toMatchObject({
        type: 'completed',
        data: { from: { status }, to: { status: 'done' } },
      })
    }
    expect(completeTask(task({ status: 'done' }), makeCtx())).toEqual({ error: 'already_done' })
  })

  it('Suivi → À faire by changing the status', () => {
    const r = ok(
      updateTask(task({ status: 'follow', plannedDate: TODAY }), { status: 'todo' }, makeCtx()),
    )
    expect(r.task.status).toBe('todo')
    expect(r.events.map((e) => e.type)).toEqual(['status_changed'])
  })

  it('Suivi → Suivi with a reminder, a check or a new date', () => {
    const f = task({ status: 'follow', plannedDate: TODAY })
    expect(ok(logFollowUp(f, { kind: 'check', date: '2026-12-15' }, makeCtx())).task.status).toBe(
      'follow',
    )
    expect(ok(followTask(f, { date: '2026-12-16' }, makeCtx())).task.plannedDate).toBe('2026-12-16')
    expect(
      ok(postponeTask(f, { date: '2026-12-17', slot: 'none' }, 'menu', makeCtx())).task.status,
    ).toBe('follow')
  })

  it('§9.11 Terminée → À faire or → Suivi (date required); completedAt cleared', () => {
    const done = task({
      status: 'done',
      plannedDate: '2026-12-01',
      completedAt: '2026-12-02T10:00:00Z',
    })
    const todo = ok(reopenTask(done, { status: 'todo' }, makeCtx()))
    expect(todo.task).toMatchObject({
      status: 'todo',
      completedAt: null,
      plannedDate: '2026-12-01',
    })
    expect(todo.events[0]?.type).toBe('reopened')
    expect(reopenTask({ ...done, plannedDate: null }, { status: 'follow' }, makeCtx())).toEqual({
      error: 'follow_requires_date',
    })
    const follow = ok(
      reopenTask(
        done,
        { status: 'follow', plannedDate: '2026-12-15', slot: 'afternoon' },
        makeCtx(),
      ),
    )
    expect(follow.task).toMatchObject({
      status: 'follow',
      plannedDate: '2026-12-15',
      slot: 'afternoon',
    })
    const undated = ok(reopenTask(done, { status: 'todo', plannedDate: null }, makeCtx()))
    expect(undated.task.plannedDate).toBeNull()
    expect(reopenTask(task(), { status: 'todo' }, makeCtx())).toEqual({ error: 'not_done' })
  })

  it('a done task cannot be followed or moved without reopening', () => {
    const done = task({ status: 'done' })
    expect(followTask(done, { date: TODAY }, makeCtx())).toEqual({ error: 'task_done' })
    expect(postponeTask(done, { date: TODAY, slot: 'none' }, 'drag', makeCtx())).toEqual({
      error: 'task_done',
    })
  })

  it('§4.3 no status changes when a date arrives or passes', () => {
    const t = task({ status: 'follow', plannedDate: '2026-12-01', dueDate: '2026-12-02' })
    displayDate(t, TODAY, cal)
    expect(t.status).toBe('follow')
    expect(t.plannedDate).toBe('2026-12-01')
  })
})

describe('§4.5 « Relance effectuée » / « Vérification effectuée »', () => {
  it('stays a follow-up, moves to the new date, logs reminder_done with from/to (not a report)', () => {
    const f = task({ status: 'follow', plannedDate: TODAY, slot: 'morning', dueDate: '2026-12-23' })
    const r = ok(
      logFollowUp(
        f,
        { kind: 'reminder', date: '2026-12-17', comment: 'trois enseignants' },
        makeCtx(),
      ),
    )
    expect(r.task).toMatchObject({
      status: 'follow',
      plannedDate: '2026-12-17',
      slot: 'morning',
      dueDate: '2026-12-23',
    })
    expect(r.events).toHaveLength(1)
    expect(r.events[0]).toMatchObject({
      type: 'reminder_done',
      comment: 'trois enseignants',
      data: {
        from: { plannedDate: TODAY, slot: 'morning' },
        to: { plannedDate: '2026-12-17', slot: 'morning' },
      },
    })
    expect(
      ok(logFollowUp(f, { kind: 'check', date: '2026-12-17', slot: 'afternoon' }, makeCtx()))
        .events[0]?.type,
    ).toBe('check_done')
  })

  it('needs a follow-up and a new date', () => {
    expect(logFollowUp(task(), { kind: 'reminder', date: TODAY }, makeCtx())).toEqual({
      error: 'not_follow',
    })
    expect(
      logFollowUp(
        task({ status: 'follow', plannedDate: TODAY }),
        { kind: 'reminder', date: null },
        makeCtx(),
      ),
    ).toEqual({ error: 'follow_requires_date' })
  })
})

describe('§6.5 manual reports', () => {
  it('logs a postponed event with from/to date and slot, and never touches the due date', () => {
    const t = task({ plannedDate: TODAY, slot: 'morning', dueDate: '2026-12-11', slotRank: 3 })
    const r = ok(postponeTask(t, { date: '2026-12-14', slot: 'afternoon' }, 'drag', makeCtx()))
    expect(r.task).toMatchObject({
      plannedDate: '2026-12-14',
      slot: 'afternoon',
      dueDate: '2026-12-11',
      priority: 'moderate',
    })
    expect(r.task.slotRank).toBe(NOW.getTime())
    expect(r.events[0]).toMatchObject({
      type: 'postponed',
      data: {
        from: { plannedDate: TODAY, slot: 'morning' },
        to: { plannedDate: '2026-12-14', slot: 'afternoon' },
        via: 'drag',
      },
    })
  })

  it('moving within the same day and slot is only a reorder: no event', () => {
    const t = task({ plannedDate: TODAY, slot: 'morning' })
    expect(postponeTask(t, { date: TODAY, slot: 'morning' }, 'drag', makeCtx())).toEqual({
      task: t,
      events: [],
    })
  })

  it('§7.5 placing an undated task is a first planning, and a to-do can go back to « À planifier »', () => {
    const r = ok(postponeTask(task(), { date: TODAY, slot: 'none' }, 'drag', makeCtx()))
    expect(r.events[0]?.type).toBe('planned_changed')
    const back = ok(
      postponeTask(task({ plannedDate: TODAY }), { date: null, slot: 'none' }, 'drag', makeCtx()),
    )
    expect(back.task.plannedDate).toBeNull()
  })

  it('§7.5 a follow-up cannot become undated', () => {
    expect(
      postponeTask(
        task({ status: 'follow', plannedDate: TODAY }),
        { date: null, slot: 'none' },
        'drag',
        makeCtx(),
      ),
    ).toEqual({ error: 'follow_requires_date' })
  })

  it('offers this afternoon, next workday, next week and a date picker', () => {
    expect(quickPostponeOptions(TODAY, cal).map((o) => [o.key, o.label, o.date, o.slot])).toEqual([
      ['this-afternoon', 'Cet après-midi', TODAY, 'afternoon'],
      ['next-workday', 'Demain', '2026-12-11', null],
      ['next-week', 'La semaine prochaine', '2026-12-14', null],
      ['pick', 'Choisir une date', null, null],
    ])
    const friday = quickPostponeOptions('2026-12-24', cal)
    expect(friday.find((o) => o.key === 'next-workday')).toMatchObject({
      label: 'Prochain jour travaillé',
      date: '2026-12-28',
    })
    const saturday = quickPostponeOptions('2026-12-26', cal)
    expect(saturday.map((o) => o.key)).toEqual(['next-workday', 'next-week', 'pick'])
    expect(saturday[1]?.date).toBe('2026-12-28')
  })
})

describe('§4.7 detail-sheet edits', () => {
  it('logs one event per tracked change, with from/to', () => {
    const t = task({ title: 'A', plannedDate: TODAY })
    const r = ok(
      updateTask(
        t,
        {
          title: 'B',
          priority: 'urgent',
          categoryId: 'cat-exam',
          dueDate: '2026-12-20',
          plannedDate: '2026-12-15',
          status: 'done',
        },
        makeCtx(),
      ),
    )
    expect(r.events.map((e) => e.type)).toEqual([
      'title_changed',
      'priority_changed',
      'category_changed',
      'due_changed',
      'planned_changed',
      'completed',
    ])
    expect(r.events[0]?.data).toMatchObject({
      from: { title: 'A' },
      to: { title: 'B' },
      titleAtEvent: 'B',
    })
    expect(r.task.completedAt).toBe(NOW.toISOString())
    const back = ok(updateTask(r.task, { status: 'todo' }, makeCtx()))
    expect(back.events[0]?.type).toBe('reopened')
    expect(back.task.completedAt).toBeNull()
  })

  it('logs nothing for description or subtasks, and nothing at all without a change', () => {
    const t = task()
    const r = ok(updateTask(t, { description: 'notes' }, makeCtx()))
    expect(r.events).toEqual([])
    expect(r.task.updatedAt).toBe(NOW.toISOString())
    expect(ok(updateTask(t, { title: t.title }, makeCtx())).task).toBe(t)
  })

  it('keeps the rules: title required, follow-up needs a date', () => {
    expect(updateTask(task(), { title: '' }, makeCtx())).toEqual({ error: 'title_required' })
    expect(updateTask(task(), { status: 'follow' }, makeCtx())).toEqual({
      error: 'follow_requires_date',
    })
    expect(
      updateTask(task({ status: 'follow', plannedDate: TODAY }), { plannedDate: null }, makeCtx()),
    ).toEqual({ error: 'follow_requires_date' })
  })
})
