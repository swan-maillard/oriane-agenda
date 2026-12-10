import type { Task, TaskEvent } from '@oriane/domain'
import { describe, expect, it } from 'vitest'
import { followNote, followNotes } from '../followNote'

const task = (over: Partial<Task> = {}) =>
  ({ id: 't1', status: 'follow', plannedDate: '2026-12-12', ...over }) as Task
const event = (over: Partial<TaskEvent>) =>
  ({
    id: 'e',
    taskId: 't1',
    type: 'created',
    at: '2026-12-01T08:00:00.000Z',
    comment: null,
    undone: false,
    data: {},
    ...over,
  }) as TaskEvent

describe('followNote', () => {
  it('est vide sans relance ni commentaire', () => {
    expect(followNote(task(), [event({})])).toBe('')
  })

  it('dit la dernière relance et son commentaire', () => {
    const events = [
      event({ id: 'a', type: 'reminder_done', at: '2026-12-02T09:00:00.000Z', comment: 'Ancien' }),
      event({
        id: 'b',
        type: 'reminder_done',
        at: '2026-12-03T09:00:00.000Z',
        comment: 'Trois enseignants manquants',
      }),
    ]
    expect(followNote(task(), events)).toBe('Relancé le 3 déc. · Trois enseignants manquants')
  })

  it('nomme une vérification', () => {
    expect(
      followNote(task(), [event({ type: 'check_done', at: '2026-12-04T09:00:00.000Z' })]),
    ).toBe('Vérifié le 4 déc.')
  })

  it('garde un commentaire seul, et ignore les événements annulés ou d’une autre tâche', () => {
    const events = [
      event({ type: 'comment', comment: 'Attend le service financier' }),
      event({
        id: 'u',
        type: 'reminder_done',
        comment: 'Annulé',
        undone: true,
        at: '2026-12-09T09:00:00.000Z',
      }),
      event({
        id: 'o',
        taskId: 'autre',
        type: 'reminder_done',
        comment: 'Autre',
        at: '2026-12-09T09:00:00.000Z',
      }),
    ]
    expect(followNote(task(), events)).toBe('Attend le service financier')
  })

  it('ne répète pas le retard, déjà sur la case', () => {
    expect(followNote(task({ plannedDate: '2026-12-03' }), [])).toBe('')
  })
})

describe('followNotes', () => {
  it('ne garde que les tâches qui ont une ligne', () => {
    const tasks = [task(), task({ id: 't2' })]
    const notes = followNotes(tasks, [event({ taskId: 't2', type: 'comment', comment: 'x' })])
    expect([...notes.keys()]).toEqual(['t2'])
  })
})
