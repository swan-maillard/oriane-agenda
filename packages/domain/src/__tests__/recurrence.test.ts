import { describe, expect, it } from 'vitest'
import { v4 as uuidv4 } from 'uuid'
import {
  materializeDue,
  materializeOne,
  MATERIALIZE_LOOKBACK_DAYS,
  occurrenceId,
  occurrencesBetween,
  virtualOccurrences,
} from '../recurrence'
import { editFutureOccurrences, pauseRule, resumeRule } from '../recurrence-edit'
import { leave, makeCal, makeCtx, NOW, rule, task, TODAY } from './fixtures'

const cal = makeCal()
const planned = (list: { plannedDate: string }[]) => list.map((o) => o.plannedDate)
const occ = (list: { occurrenceDate: string }[]) => list.map((o) => o.occurrenceDate)

describe('§6.7 recurrence frequencies', () => {
  it('every workday skips weekends and holidays', () => {
    const r = rule({ frequency: 'workdays', startDate: '2026-12-01' })
    expect(planned(occurrencesBetween(r, '2026-12-21', '2026-12-27', cal))).toEqual([
      '2026-12-21',
      '2026-12-22',
      '2026-12-23',
      '2026-12-24',
    ])
  })

  it('weekly on Monday from 11 January to 29 March, Easter Monday postponed to Tuesday', () => {
    const r = rule({ startDate: '2027-01-11', endDate: '2027-03-29' })
    const list = occurrencesBetween(r, '2027-01-01', '2027-04-30', cal)
    expect(list).toHaveLength(12)
    expect(list[0]).toEqual({ occurrenceDate: '2027-01-11', plannedDate: '2027-01-11' })
    expect(list.at(-1)).toEqual({ occurrenceDate: '2027-03-29', plannedDate: '2027-03-30' })
  })

  it('§12.8 skip drops an occurrence on a non-working day, postpone moves it', () => {
    const r = rule({ startDate: '2027-01-11', endDate: '2027-03-29', nonWorkingRule: 'skip' })
    expect(occurrencesBetween(r, '2027-01-01', '2027-04-30', cal)).toHaveLength(11)
    const onLeave = makeCal([leave('2027-02-01', '2027-02-05')])
    expect(
      occurrencesBetween(rule({ startDate: '2027-01-11' }), '2027-02-01', '2027-02-07', onLeave),
    ).toEqual([])
    expect(
      occurrencesBetween(rule({ startDate: '2027-01-11' }), '2027-02-08', '2027-02-08', onLeave),
    ).toEqual([
      { occurrenceDate: '2027-02-01', plannedDate: '2027-02-08' },
      { occurrenceDate: '2027-02-08', plannedDate: '2027-02-08' },
    ])
  })

  it('every two weeks is anchored on the week of the start date', () => {
    const r = rule({ frequency: 'biweekly', startDate: '2027-01-13', weekdays: [1, 3] })
    expect(planned(occurrencesBetween(r, '2027-01-01', '2027-02-12', cal))).toEqual([
      '2027-01-13',
      '2027-01-25',
      '2027-01-27',
      '2027-02-08',
      '2027-02-10',
    ])
  })

  it('weekly without chosen weekdays uses the start date weekday', () => {
    const r = rule({ startDate: '2027-01-13', weekdays: [] })
    expect(planned(occurrencesBetween(r, '2027-01-01', '2027-01-31', cal))).toEqual([
      '2027-01-13',
      '2027-01-20',
      '2027-01-27',
    ])
  })

  it('chosen weekdays (Tuesday and Thursday)', () => {
    const r = rule({ frequency: 'weekdays', weekdays: [2, 4], startDate: '2027-01-11' })
    expect(planned(occurrencesBetween(r, '2027-01-11', '2027-01-17', cal))).toEqual([
      '2027-01-12',
      '2027-01-14',
    ])
  })

  it('§12.9 monthly on the 31st falls on 30 November and 28 or 29 February, then the workday rule', () => {
    const r = rule({
      frequency: 'monthly',
      monthDay: 31,
      startDate: '2026-10-31',
      nonWorkingRule: 'skip',
    })
    const list = occurrencesBetween(
      r,
      '2026-10-01',
      '2028-03-31',
      makeCal([], { workdays: [1, 2, 3, 4, 5, 6, 7] }),
    )
    expect(occ(list)).toContain('2026-11-30')
    expect(occ(list)).toContain('2027-02-28')
    expect(occ(list)).toContain('2028-02-29')
    expect(list).toHaveLength(18)
    const postponed = occurrencesBetween(r, '2026-10-01', '2027-03-31', cal).concat()
    expect(
      planned(
        occurrencesBetween({ ...r, nonWorkingRule: 'postpone' }, '2026-10-01', '2026-11-30', cal),
      ),
    ).toEqual(['2026-11-02', '2026-11-30'])
    expect(postponed.find((o) => o.occurrenceDate === '2026-10-31')).toBeUndefined()
  })

  it('monthly without a month day uses the start date day', () => {
    const r = rule({ frequency: 'monthly', startDate: '2027-01-15' })
    expect(planned(occurrencesBetween(r, '2027-01-01', '2027-03-31', cal))).toEqual([
      '2027-01-15',
      '2027-02-15',
      '2027-03-15',
    ])
  })

  it('§9.10 two occurrences landing on the same day are both kept', () => {
    const r = rule({ frequency: 'weekdays', weekdays: [6, 7], startDate: '2027-01-11' })
    const list = occurrencesBetween(r, '2027-01-18', '2027-01-18', cal)
    expect(list).toEqual([
      { occurrenceDate: '2027-01-16', plannedDate: '2027-01-18' },
      { occurrenceDate: '2027-01-17', plannedDate: '2027-01-18' },
    ])
  })

  it('respects start and end dates and returns nothing for an empty window', () => {
    const r = rule({ startDate: '2027-01-11', endDate: '2027-01-18' })
    expect(planned(occurrencesBetween(r, '2026-12-01', '2027-02-28', cal))).toEqual([
      '2027-01-11',
      '2027-01-18',
    ])
    expect(occurrencesBetween(r, '2026-12-01', '2026-12-31', cal)).toEqual([])
  })
})

describe('§6.7 pause and resume', () => {
  it('a pause gives no occurrence in its span; open-ended until resumed', () => {
    const base = rule({ startDate: '2027-01-11' })
    const paused = pauseRule(base, '2027-02-01', '2027-02-14', NOW)
    expect(planned(occurrencesBetween(paused, '2027-01-25', '2027-02-22', cal))).toEqual([
      '2027-01-25',
      '2027-02-15',
      '2027-02-22',
    ])
    const open = pauseRule(base, '2027-02-01', null, NOW)
    expect(planned(occurrencesBetween(open, '2027-01-25', '2027-03-31', cal))).toEqual([
      '2027-01-25',
    ])
    const resumed = resumeRule(open, '2027-02-17', NOW)
    expect(resumed.pausedUntil).toBe('2027-02-16')
    expect(planned(occurrencesBetween(resumed, '2027-01-25', '2027-03-01', cal))).toEqual([
      '2027-01-25',
      '2027-02-22',
      '2027-03-01',
    ])
  })

  it('resuming a pause not started removes it; a finished pause or none is left as is', () => {
    const future = pauseRule(rule(), '2027-03-01', null, NOW)
    expect(resumeRule(future, '2027-02-17', NOW)).toMatchObject({
      pausedFrom: null,
      pausedUntil: null,
    })
    const finished = pauseRule(rule(), '2027-01-01', '2027-01-10', NOW)
    expect(resumeRule(finished, '2027-02-17', NOW)).toBe(finished)
    const none = rule()
    expect(resumeRule(none, '2027-02-17', NOW)).toBe(none)
  })
})

describe('materialisation', () => {
  const r = rule({ startDate: '2026-11-30' })

  it('uses a deterministic UUID v5 per rule and occurrence date', () => {
    const id = occurrenceId(r.id, '2026-12-07')
    expect(id).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-5[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/)
    expect(occurrenceId(r.id, '2026-12-07')).toBe(id)
    expect(occurrenceId(r.id, '2026-12-14')).not.toBe(id)
  })

  it('creates due occurrences up to today, idempotently, and never recreates a trashed one', () => {
    const first = materializeDue([r], [], TODAY, cal, makeCtx())
    expect(first.map((x) => x.task.plannedDate)).toEqual(['2026-11-30', '2026-12-07'])
    expect(first[0]?.task).toMatchObject({
      recurrenceId: r.id,
      occurrenceDate: '2026-11-30',
      status: 'todo',
      slot: 'morning',
      title: 'Tableau de suivi',
    })
    expect(first[0]?.events[0]).toMatchObject({ type: 'created', data: { recurrenceId: r.id } })
    const tasks = first.map((x) => x.task)
    expect(materializeDue([r], tasks, TODAY, cal, makeCtx())).toEqual([])
    const trashed = [{ ...tasks[0]!, deletedAt: '2026-12-01T10:00:00Z' }, tasks[1]!]
    expect(materializeDue([r], trashed, TODAY, cal, makeCtx())).toEqual([])
  })

  it('§9.9 an old occurrence stays when the next arrives, and is late on its own', () => {
    const [a, b] = materializeDue([r], [], TODAY, cal, makeCtx()).map((x) => x.task)
    expect(a?.id).not.toBe(b?.id)
    expect(a?.plannedDate).toBe('2026-11-30')
  })

  it(`only looks back ${MATERIALIZE_LOOKBACK_DAYS} days, under the 30-day trash purge`, () => {
    const old = rule({ startDate: '2026-10-05' })
    expect(materializeDue([old], [], TODAY, cal, makeCtx()).map((x) => x.task.plannedDate)).toEqual(
      ['2026-11-16', '2026-11-23', '2026-11-30', '2026-12-07'],
    )
  })

  it('copies template subtasks unchecked with stable ids', () => {
    const withSub = rule({
      startDate: '2026-12-07',
      template: { ...r.template, subtasks: [{ id: 'x', title: 'Étape', done: true }] },
    })
    const [one] = materializeDue([withSub], [], TODAY, cal, makeCtx())
    expect(one?.task.subtasks).toEqual([
      { id: expect.stringMatching(/^[0-9a-f-]{36}$/), title: 'Étape', done: false },
    ])
  })

  it('previews future occurrences as virtual tasks, minus the materialised ones', () => {
    const virtual = virtualOccurrences([r], [], '2026-12-01', '2026-12-31', TODAY, cal)
    expect(virtual.map((v) => v.plannedDate)).toEqual(['2026-12-14', '2026-12-21', '2026-12-28'])
    expect(virtual.every((v) => v.virtual)).toBe(true)
    const one = materializeOne(
      r,
      { occurrenceDate: '2026-12-14', plannedDate: '2026-12-14' },
      makeCtx(),
    )
    expect(one.task.id).toBe(virtual[0]?.id)
    expect(
      virtualOccurrences([r], [one.task], '2026-12-15', '2026-12-31', TODAY, cal),
    ).toHaveLength(2)
    expect(
      virtualOccurrences([r], [one.task], '2026-12-01', '2026-12-31', TODAY, cal),
    ).toHaveLength(2)
  })
})

describe('§6.7 edit all future occurrences', () => {
  it('closes the rule the day before, starts a new one, updates future open occurrences only', () => {
    const r = rule({ startDate: '2026-11-30' })
    const ctx = { ...makeCtx(), newId: () => uuidv4() }
    const mk = (date: string, extra = {}) => ({
      ...materializeOne(r, { occurrenceDate: date, plannedDate: date }, ctx).task,
      ...extra,
    })
    const past = mk('2026-12-07')
    const future = mk('2026-12-14')
    const futureDone = mk('2026-12-21', { status: 'done', completedAt: '2026-12-10T08:00:00Z' })
    const other = task({ recurrenceId: 'another' })
    const res = editFutureOccurrences(
      r,
      '2026-12-14',
      { template: { title: 'Tableau mis à jour', priority: 'urgent' } },
      [past, future, futureDone, other],
      ctx,
    )
    expect(res.closedRule.endDate).toBe('2026-12-13')
    expect(res.newRule).toMatchObject({
      startDate: '2026-12-14',
      template: { title: 'Tableau mis à jour', priority: 'urgent', slot: 'morning' },
    })
    expect(res.newRule.id).not.toBe(r.id)
    expect(res.updatedTasks.map((u) => u.task.id)).toEqual([future.id, futureDone.id])
    expect(res.updatedTasks[0]?.task).toMatchObject({
      title: 'Tableau mis à jour',
      priority: 'urgent',
      recurrenceId: res.newRule.id,
    })
    expect(res.updatedTasks[0]?.events.map((e) => e.type)).toEqual([
      'title_changed',
      'priority_changed',
    ])
    expect(res.updatedTasks[1]?.task).toMatchObject({
      title: 'Tableau de suivi',
      status: 'done',
      recurrenceId: res.newRule.id,
    })
    const all = [past, ...res.updatedTasks.map((u) => u.task)]
    const previews = virtualOccurrences(
      [res.closedRule, res.newRule],
      all,
      '2026-12-11',
      '2026-12-31',
      TODAY,
      cal,
    )
    expect(previews.map((p) => [p.plannedDate, p.title])).toEqual([
      ['2026-12-28', 'Tableau mis à jour'],
    ])
  })

  it('a rejected template change only moves the occurrence to the new rule', () => {
    const r = rule({ startDate: '2026-11-30' })
    const t = materializeOne(
      r,
      { occurrenceDate: '2026-12-14', plannedDate: '2026-12-14' },
      makeCtx(),
    ).task
    const res = editFutureOccurrences(r, '2026-12-14', { template: { title: '' } }, [t], makeCtx())
    expect(res.updatedTasks[0]?.task.title).toBe('Tableau de suivi')
    expect(res.updatedTasks[0]?.events).toEqual([])
    expect(
      editFutureOccurrences(r, '2026-12-14', { frequency: 'workdays' }, [t], makeCtx()).newRule
        .frequency,
    ).toBe('workdays')
  })
})
