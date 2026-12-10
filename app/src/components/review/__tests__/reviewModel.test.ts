import type { Task, TaskEvent } from '@oriane/domain'
import { describe, expect, it } from 'vitest'
import {
  buildCounters,
  counterLabel,
  eventsRange,
  pastWeeks,
  weekDistance,
  weekRange,
} from '../reviewModel'

const task = (id: string, over: Partial<Task> = {}): Task => ({
  id,
  title: `Tâche ${id}`,
  status: 'todo',
  priority: 'moderate',
  categoryId: null,
  plannedDate: null,
  slot: 'morning',
  dueDate: null,
  description: '',
  subtasks: [],
  recurrenceId: null,
  occurrenceDate: null,
  slotRank: 0,
  priorityRank: null,
  createdAt: '2026-11-01T08:00:00Z',
  completedAt: null,
  deletedAt: null,
  updatedAt: '2026-11-01T08:00:00Z',
  ...over,
})

const event = (taskId: string, type: TaskEvent['type'], at: string, data = {}): TaskEvent => ({
  id: `${taskId}-${type}-${at}`,
  taskId,
  type,
  at,
  data,
  comment: null,
  undone: false,
})

const WEEK = '2026-12-07'
const TODAY = '2026-12-10'

describe('buildCounters', () => {
  const tasks = [
    task('A', { status: 'done' }),
    task('B', { status: 'follow', plannedDate: '2026-12-15' }),
    task('C', { plannedDate: '2026-12-08' }),
  ]
  const events = [
    event('A', 'completed', '2026-12-08T09:00:00Z'),
    event('B', 'reminder_done', '2026-12-07T10:00:00Z', { titleAtEvent: 'Relance enseignants' }),
    event('B', 'check_done', '2026-12-09T10:00:00Z'),
    event('C', 'postponed', '2026-12-08T11:00:00Z'),
    event('C', 'postponed', '2026-12-09T11:00:00Z'),
  ]

  it('compte chaque tâche terminée ou reportée une fois, chaque suivi une fois par action', () => {
    const counters = buildCounters(WEEK, events, tasks, TODAY)
    expect(counters.map((c) => [c.key, c.count])).toEqual([
      ['completed', 1],
      ['followUps', 2],
      ['postponed', 1],
      ['late', 1],
    ])
  })

  it('détaille chaque compteur avec les tâches ou les actions', () => {
    const [completed, followUps, postponed, late] = buildCounters(WEEK, events, tasks, TODAY)
    expect(completed?.items.map((i) => i.title)).toEqual(['Tâche A'])
    expect(completed?.items[0]?.note).toBe('Terminée mardi 8 décembre')
    expect(postponed?.items[0]?.note).toBe('Reportée 2 fois, dernière fois mercredi 9 décembre')
    expect(followUps?.items[0]).toMatchObject({
      title: 'Relance enseignants',
      note: 'Relance effectuée · lundi 7 décembre',
    })
    expect(followUps?.items[1]?.note).toContain('Vérification effectuée')
    expect(late?.items.map((i) => i.taskId)).toEqual(['C'])
  })

  it('rend en retard, pour une semaine close, la situation de sa fin', () => {
    // C is planned the 8th: late at the closure of the week of the 7th even if done afterwards.
    const done = [task('C', { plannedDate: '2026-12-08', status: 'done' })]
    const later = [event('C', 'completed', '2026-12-14T09:00:00Z', { from: { status: 'todo' } })]
    const counters = buildCounters(WEEK, later, done, '2026-12-16')
    expect(counters[3]?.items.map((i) => i.taskId)).toEqual(['C'])
    expect(counters[0]?.count).toBe(0)
  })

  it('ignore une tâche purgée mais compte son action', () => {
    const counters = buildCounters(
      WEEK,
      [event('Z', 'completed', '2026-12-08T09:00:00Z')],
      [],
      TODAY,
    )
    expect(counters[0]).toMatchObject({ count: 1, items: [] })
  })
})

describe('eventsRange', () => {
  it('va jusqu’à aujourd’hui pour une semaine close, au dimanche pour la semaine en cours', () => {
    expect(eventsRange('2026-11-30', TODAY)).toEqual({ from: '2026-11-30', to: TODAY })
    expect(eventsRange('2026-12-09', TODAY)).toEqual({ from: '2026-12-07', to: '2026-12-13' })
  })

  it('remonte autant de semaines que demandé', () => {
    expect(eventsRange('2026-12-07', TODAY, 4)).toEqual({ from: '2026-11-09', to: '2026-12-13' })
  })
})

describe('weekRange', () => {
  it('nomme la semaine travaillée, le mois une fois, l’année quand elle change', () => {
    expect(weekRange('2026-12-09', [1, 2, 3, 4, 5], TODAY)).toBe('Semaine du 7 au 11 décembre')
    expect(weekRange('2026-11-30', [1, 2, 3, 4], TODAY)).toBe(
      'Semaine du 30 novembre au 3 décembre',
    )
    expect(weekRange('2027-03-01', [1, 2, 3, 4, 5], TODAY)).toBe('Semaine du 1er au 5 mars 2027')
  })
})

describe('weekDistance', () => {
  it('situe la semaine par rapport à la semaine en cours', () => {
    expect(weekDistance('2026-12-09', '2026-12-07')).toBe('Cette semaine')
    expect(weekDistance('2026-12-02', '2026-12-07')).toBe('La semaine dernière')
    expect(weekDistance('2026-11-16', '2026-12-07')).toBe('Il y a 3 semaines')
  })
})

describe('counterLabel', () => {
  it('accorde l’intitulé au nombre, zéro au singulier', () => {
    expect(counterLabel('completed', 0)).toBe('tâche terminée')
    expect(counterLabel('followUps', 2)).toBe('suivis effectués')
  })
})

describe('pastWeeks', () => {
  it('compte les quatre semaines précédentes, la plus récente d’abord', () => {
    const weeks = pastWeeks(
      '2026-12-07',
      [event('a', 'completed', '2026-12-01T09:00:00Z')],
      [task('a', { status: 'done', completedAt: '2026-12-01T09:00:00Z' })],
      TODAY,
    )
    expect(weeks.map((w) => w.weekStart)).toEqual([
      '2026-11-30',
      '2026-11-23',
      '2026-11-16',
      '2026-11-09',
    ])
    expect(weeks[0]?.counts.completed).toBe(1)
    expect(weeks[1]?.counts.completed).toBe(0)
  })
})
