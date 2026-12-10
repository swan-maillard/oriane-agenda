import { describe, expect, it } from 'vitest'
import { addDays, startOfWeek } from '../dates'
import {
  activeFilterCount,
  emptyFilters,
  filterTasks,
  matchesFilters,
  normalizeText,
  prepareSearch,
  searchText,
} from '../filters'
import { leaveDeadlineWarnings, planningWarnings } from '../warnings'
import { categories, event, leave, makeCal, task, TODAY } from './fixtures'

const cal = makeCal()

describe('§9.2 / §9.3 / §9.6 / §9.7 planning warnings', () => {
  it('§9.2 a follow-up without a date must get one', () => {
    expect(
      planningWarnings({ status: 'follow', plannedDate: null, dueDate: null }, TODAY, cal),
    ).toEqual([{ code: 'follow_without_date' }])
    expect(
      planningWarnings({ status: 'todo', plannedDate: null, dueDate: null }, TODAY, cal),
    ).toEqual([])
  })

  it('§9.3 a past date is flagged but allowed', () => {
    expect(
      planningWarnings({ status: 'todo', plannedDate: '2026-12-09', dueDate: null }, TODAY, cal),
    ).toEqual([{ code: 'past_date', date: '2026-12-09' }])
  })

  it('§9.6 a planned date after the due date is flagged', () => {
    expect(
      planningWarnings(
        { status: 'todo', plannedDate: '2026-12-15', dueDate: '2026-12-14' },
        TODAY,
        cal,
      ),
    ).toEqual([{ code: 'after_due', date: '2026-12-15', dueDate: '2026-12-14' }])
  })

  it('§9.7 a non-working day is flagged with the next workday suggested', () => {
    const w = planningWarnings(
      { status: 'todo', plannedDate: '2026-12-25', dueDate: null },
      TODAY,
      cal,
    )
    expect(w).toEqual([
      {
        code: 'non_working_day',
        date: '2026-12-25',
        day: { date: '2026-12-25', kind: 'holiday', label: 'Noël' },
        suggestion: '2026-12-28',
      },
    ])
    expect(
      planningWarnings({ status: 'todo', plannedDate: TODAY, dueDate: TODAY }, TODAY, cal),
    ).toEqual([])
  })
})

describe('§9.8 deadlines during an upcoming leave', () => {
  it('flags active tasks due inside a leave starting within 5 workdays', () => {
    const absences = [
      leave('2026-12-16', '2026-12-18'),
      leave('2027-01-18', '2027-01-22'),
      leave('2026-12-01', '2026-12-31'),
    ]
    const tasks = [
      task({ id: 'in2', dueDate: '2026-12-18' }),
      task({ id: 'in1', dueDate: '2026-12-16' }),
      task({ id: 'before', dueDate: '2026-12-15' }),
      task({ id: 'done', dueDate: '2026-12-17', status: 'done' }),
      task({ id: 'far', dueDate: '2027-01-19' }),
    ]
    const w = leaveDeadlineWarnings(tasks, absences, TODAY, makeCal(absences.slice(0, 2)))
    expect(w).toHaveLength(1)
    expect(w[0]?.absence.startDate).toBe('2026-12-16')
    expect(w[0]?.tasks.map((t) => t.id)).toEqual(['in1', 'in2'])
    expect(leaveDeadlineWarnings([], absences, TODAY, cal)).toEqual([])
  })
})

describe('§7.11 search and combinable filters', () => {
  const ctx = {
    today: TODAY,
    categories,
    events: [
      event({
        taskId: 'h',
        type: 'comment',
        at: '2026-12-01T10:00:00Z',
        comment: 'Mme Lefèvre a répondu',
      }),
    ],
  }

  it('combines filters: urgent follow-ups of « Examens et notes » planned next week', () => {
    const nextMonday = addDays(startOfWeek(TODAY), 7)
    const f = {
      ...emptyFilters(),
      status: ['follow' as const],
      priority: ['urgent' as const],
      categoryIds: ['cat-exam'],
      planned: { from: nextMonday, to: addDays(nextMonday, 6) },
    }
    const tasks = [
      task({
        id: 'yes',
        status: 'follow',
        priority: 'urgent',
        categoryId: 'cat-exam',
        plannedDate: '2026-12-15',
      }),
      task({
        id: 'thisweek',
        status: 'follow',
        priority: 'urgent',
        categoryId: 'cat-exam',
        plannedDate: '2026-12-11',
      }),
      task({ id: 'moderate', status: 'follow', categoryId: 'cat-exam', plannedDate: '2026-12-15' }),
      task({ id: 'todo', priority: 'urgent', categoryId: 'cat-exam', plannedDate: '2026-12-15' }),
      task({
        id: 'stage',
        status: 'follow',
        priority: 'urgent',
        categoryId: 'cat-stage',
        plannedDate: '2026-12-15',
      }),
      task({ id: 'undated', priority: 'urgent', categoryId: 'cat-exam' }),
      task({
        id: 'trash',
        status: 'follow',
        priority: 'urgent',
        categoryId: 'cat-exam',
        plannedDate: '2026-12-15',
        deletedAt: 'x',
      }),
    ]
    expect(filterTasks(tasks, f, ctx).map((t) => t.id)).toEqual(['yes'])
    expect(activeFilterCount(f)).toBe(4)
  })

  it('filters by no category, due and done ranges, overdue and undated', () => {
    const none = { ...emptyFilters(), categoryIds: ['none'] }
    expect(matchesFilters(task(), none, ctx)).toBe(true)
    expect(matchesFilters(task({ categoryId: 'cat-exam' }), none, ctx)).toBe(false)
    const due = { ...emptyFilters(), due: { from: null, to: '2026-12-12' } }
    expect(matchesFilters(task({ dueDate: '2026-12-12' }), due, ctx)).toBe(true)
    expect(matchesFilters(task({ dueDate: '2026-12-13' }), due, ctx)).toBe(false)
    expect(matchesFilters(task(), due, ctx)).toBe(false)
    const done = { ...emptyFilters(), done: { from: TODAY, to: null } }
    expect(
      matchesFilters(task({ status: 'done', completedAt: '2026-12-09T23:30:00Z' }), done, ctx),
    ).toBe(true)
    expect(
      matchesFilters(task({ status: 'done', completedAt: '2026-12-09T10:00:00Z' }), done, ctx),
    ).toBe(false)
    const overdue = { ...emptyFilters(), overdue: true }
    expect(matchesFilters(task({ plannedDate: '2026-12-01' }), overdue, ctx)).toBe(true)
    expect(matchesFilters(task({ plannedDate: TODAY }), overdue, ctx)).toBe(false)
    const undated = { ...emptyFilters(), undated: true }
    expect(matchesFilters(task(), undated, ctx)).toBe(true)
    expect(matchesFilters(task({ plannedDate: TODAY }), undated, ctx)).toBe(false)
    expect(
      matchesFilters(task({ status: 'done' }), { ...emptyFilters(), status: ['todo'] }, ctx),
    ).toBe(false)
    expect(
      activeFilterCount({ ...emptyFilters(), planned: { from: null, to: null }, text: 'x' }),
    ).toBe(0)
    expect(
      activeFilterCount({
        ...emptyFilters(),
        due: { from: TODAY, to: null },
        done: { from: TODAY, to: null },
        overdue: true,
        undated: true,
      }),
    ).toBe(4)
  })

  it('searches title, description, category, subtasks and history, ignoring case and accents', () => {
    const t = task({
      id: 'h',
      title: 'Relance enseignants',
      description: 'Notes du DU',
      categoryId: 'cat-exam',
      subtasks: [{ id: 's', title: 'Procès-verbal', done: false }],
    })
    expect(searchText(t, '  RELANCE  ', ctx)).toBe(true)
    expect(searchText(t, 'examens', ctx)).toBe(true)
    expect(searchText(t, 'lefevre repondu', ctx)).toBe(true)
    expect(searchText(t, 'proces', ctx)).toBe(true)
    expect(searchText(t, 'du relance', ctx)).toBe(true)
    expect(searchText(t, 'stage', ctx)).toBe(false)
    expect(searchText(t, '', ctx)).toBe(true)
    expect(searchText(task(), 'x', { today: TODAY, categories })).toBe(false)
    expect(matchesFilters(t, { ...emptyFilters(), text: 'lefèvre' }, ctx)).toBe(true)
    expect(normalizeText(' Élève  À ')).toBe('eleve a')
  })

  it('sees a replaced task and a new list of events, its texts being cached by identity', () => {
    const t = task({ id: 'c', title: 'Convention' })
    const events = [
      event({ taskId: 'c', type: 'comment', at: '2026-12-01T08:00:00Z', comment: 'premier envoi' }),
    ]
    expect(searchText(t, 'premier', { today: TODAY, categories, events })).toBe(true)
    expect(searchText(t, 'rappel', { today: TODAY, categories, events })).toBe(false)
    const more = [
      ...events,
      event({ taskId: 'c', type: 'comment', at: '2026-12-02T08:00:00Z', comment: 'Rappel envoyé' }),
    ]
    expect(searchText(t, 'rappel', { today: TODAY, categories, events: more })).toBe(true)
    expect(searchText({ ...t, title: 'Avenant' }, 'avenant', { today: TODAY, categories })).toBe(
      true,
    )
    expect(searchText(t, 'avenant', { today: TODAY, categories })).toBe(false)
  })

  it('finds the same tasks once the caches are prepared ahead', () => {
    const t = task({ id: 'p', title: 'Jury' })
    const events = [
      event({ taskId: 'p', type: 'comment', at: '2026-12-01T08:00:00Z', comment: '' }),
      event({ taskId: 'p', type: 'comment', at: '2026-12-02T08:00:00Z', comment: 'Salle B12' }),
    ]
    prepareSearch([t], events)
    expect(searchText(t, 'jury salle', { today: TODAY, categories, events })).toBe(true)
    expect(searchText(t, 'b12', { today: TODAY, categories, events })).toBe(true)
    expect(searchText(t, 'amphi', { today: TODAY, categories, events })).toBe(false)
  })
})
