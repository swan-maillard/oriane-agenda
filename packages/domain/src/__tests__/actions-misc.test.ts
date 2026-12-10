import { describe, expect, it } from 'vitest'
import { completeTask, postponeTask } from '../actions'
import {
  addComment,
  addSubtask,
  deleteTask,
  duplicateTask,
  isError,
  removeSubtask,
  restoreTask,
  toggleSubtask,
  undo,
} from '../actions-misc'
import { markUndone } from '../events'
import { weekReview } from '../review'
import { isLate } from '../task-state'
import { makeCtx, NOW, ok, task, TODAY } from './fixtures'

describe('§9.12 duplicate', () => {
  const source = task({
    id: 'src',
    title: 'Jury DU',
    description: 'salle B',
    categoryId: 'cat-exam',
    priority: 'urgent',
    status: 'done',
    plannedDate: '2026-11-02',
    dueDate: '2026-11-05',
    completedAt: '2026-11-03T10:00:00Z',
    subtasks: [{ id: 's1', title: 'Convocations', done: true }],
  })

  it('copies title, description, category, priority, resets subtasks; to do, undated, new id', () => {
    const r = ok(duplicateTask(source, makeCtx()))
    expect(r.task).toMatchObject({
      title: 'Jury DU',
      description: 'salle B',
      categoryId: 'cat-exam',
      priority: 'urgent',
      status: 'todo',
      plannedDate: null,
      slot: 'none',
      dueDate: null,
      completedAt: null,
    })
    expect(r.task.id).not.toBe('src')
    expect(r.task.subtasks).toEqual([{ id: 'id-2', title: 'Convocations', done: false }])
    expect(r.events.map((e) => e.type)).toEqual(['created', 'duplicated_from'])
    expect(r.events[1]?.data).toMatchObject({ sourceId: 'src' })
    expect(r.events.every((e) => e.taskId === r.task.id)).toBe(true)
    expect(source.subtasks[0]?.done).toBe(true)
  })

  it('may take a new date and slot', () => {
    const r = ok(duplicateTask(source, makeCtx(), { plannedDate: '2026-12-14', slot: 'morning' }))
    expect(r.task).toMatchObject({ plannedDate: '2026-12-14', slot: 'morning' })
    expect(ok(duplicateTask(source, makeCtx(), { plannedDate: '2026-12-14' })).task.slot).toBe(
      'none',
    )
  })
})

describe('§9.13 trash', () => {
  it('deletes to the trash and restores with everything; a past date is late again', () => {
    const t = task({ plannedDate: '2026-12-01' })
    const del = ok(deleteTask(t, makeCtx()))
    expect(del.task.deletedAt).toBe(NOW.toISOString())
    expect(del.events[0]?.type).toBe('deleted')
    expect(isLate(del.task, TODAY)).toBe(false)
    expect(deleteTask(del.task, makeCtx())).toEqual({ error: 'already_deleted' })
    const res = ok(restoreTask(del.task, makeCtx()))
    expect(res.task).toEqual({ ...t, updatedAt: NOW.toISOString() })
    expect(res.events[0]?.type).toBe('restored')
    expect(isLate(res.task, TODAY)).toBe(true)
    expect(restoreTask(t, makeCtx())).toEqual({ error: 'not_deleted' })
  })
})

describe('comments and subtasks', () => {
  it('a comment is a history event', () => {
    const t = task()
    const r = ok(addComment(t, ' Trois enseignants manquent ', makeCtx()))
    expect(r.task).toBe(t)
    expect(r.events[0]).toMatchObject({ type: 'comment', comment: 'Trois enseignants manquent' })
    expect(addComment(t, '  ', makeCtx())).toEqual({ error: 'empty_comment' })
  })

  it('adds, toggles and removes subtasks without history', () => {
    const added = ok(addSubtask(task(), ' Vérifier les pièces ', makeCtx()))
    expect(added.task.subtasks).toEqual([{ id: 'id-1', title: 'Vérifier les pièces', done: false }])
    expect(addSubtask(task(), '', makeCtx())).toEqual({ error: 'title_required' })
    const toggled = ok(toggleSubtask(added.task, 'id-1', makeCtx()))
    expect(toggled.task.subtasks[0]?.done).toBe(true)
    expect(toggleSubtask(added.task, 'nope', makeCtx())).toEqual({ error: 'subtask_not_found' })
    expect(ok(removeSubtask(toggled.task, 'id-1', makeCtx())).task.subtasks).toEqual([])
    expect(removeSubtask(added.task, 'nope', makeCtx())).toEqual({ error: 'subtask_not_found' })
    expect(isError({ error: 'x' })).toBe(true)
    expect(isError(added)).toBe(false)
  })
})

describe('§9.14 undo', () => {
  it('restores the task and marks the events undone; the review ignores them', () => {
    const before = task({ id: 'u', plannedDate: TODAY })
    const done = ok(completeTask(before, makeCtx()))
    const moved = ok(postponeTask(before, { date: '2026-12-14', slot: 'none' }, 'menu', makeCtx()))
    const u1 = undo(before, done.events)
    expect(u1.task).toBe(before)
    expect(u1.undoEventIds).toEqual([done.events[0]?.id])
    const history = markUndone(
      [...done.events, ...moved.events.map((e) => ({ ...e, id: 'm1' }))],
      [...u1.undoEventIds, 'm1'],
    )
    expect(history.every((e) => e.undone)).toBe(true)
    const review = weekReview('2026-12-07', history, [before], TODAY)
    expect(review.completed).toEqual([])
    expect(review.postponed).toEqual([])
  })
})
