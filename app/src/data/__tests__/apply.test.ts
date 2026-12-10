import { defaultSettings, type Category } from '@oriane/domain'
import { describe, expect, it } from 'vitest'
import { applyCommand, type DataState } from '../apply'
import { makeEvent, makeTask, NOW } from './harness'

const at = NOW.toISOString()
const state = (over: Partial<DataState> = {}): DataState => ({
  tasks: [],
  events: [],
  categories: [],
  recurrences: [],
  absences: [],
  resources: [],
  templates: [],
  settings: structuredClone(defaultSettings),
  ...over,
})
const category = (id: string, position: number): Category => ({
  id,
  name: id,
  color: 'lilas',
  position,
  updatedAt: at,
})

describe('applyCommand', () => {
  it('task.upsert crée puis remplace la tâche et ajoute ses événements une seule fois', () => {
    const s = state()
    const task = makeTask()
    const event = makeEvent(task.id, { type: 'created' })
    applyCommand(s, { type: 'task.upsert', payload: { task, events: [event] } })
    applyCommand(s, {
      type: 'task.upsert',
      payload: { task: { ...task, title: 'Autre' }, events: [event] },
    })
    expect(s.tasks).toEqual([{ ...task, title: 'Autre' }])
    expect(s.events).toEqual([event])
  })

  it('task.delete et task.restore posent puis retirent deletedAt, avec leur événement', () => {
    const task = makeTask()
    const s = state({ tasks: [task] })
    const del = makeEvent(task.id, { type: 'deleted' })
    applyCommand(s, { type: 'task.delete', payload: { id: task.id, event: del } })
    expect(s.tasks[0]?.deletedAt).toBe(del.at)
    const back = makeEvent(task.id, { type: 'restored' })
    applyCommand(s, { type: 'task.restore', payload: { id: task.id, event: back } })
    expect(s.tasks[0]?.deletedAt).toBeNull()
    expect(s.events.map((e) => e.type)).toEqual(['deleted', 'restored'])
  })

  it("task.purge retire la tâche et son historique, pas celui d'une autre", () => {
    const a = makeTask()
    const b = makeTask()
    const s = state({ tasks: [a, b], events: [makeEvent(a.id), makeEvent(b.id)] })
    applyCommand(s, { type: 'task.purge', payload: { id: a.id } })
    expect(s.tasks).toEqual([b])
    expect(s.events.map((e) => e.taskId)).toEqual([b.id])
  })

  it('event.undo marque les événements annulés', () => {
    const e1 = makeEvent('t')
    const e2 = makeEvent('t')
    const s = state({ events: [e1, e2] })
    applyCommand(s, { type: 'event.undo', payload: { eventIds: [e2.id] } })
    expect(s.events.map((e) => e.undone)).toEqual([false, true])
  })

  it('category.delete détache les tâches ; category.reorder renumérote', () => {
    const task = makeTask({ categoryId: 'a' })
    const s = state({ tasks: [task], categories: [category('a', 0), category('b', 1)] })
    applyCommand(s, { type: 'category.reorder', payload: { ids: ['b', 'a'] } })
    expect(s.categories.map((c) => [c.id, c.position])).toEqual([
      ['a', 1],
      ['b', 0],
    ])
    applyCommand(s, { type: 'category.delete', payload: { id: 'a' } })
    expect(s.categories.map((c) => c.id)).toEqual(['b'])
    expect(s.tasks[0]?.categoryId).toBeNull()
  })

  it('les autres entités se créent, se remplacent et se suppriment', () => {
    const s = state()
    const absence = {
      id: 'x',
      kind: 'leave' as const,
      startDate: '2026-12-21',
      endDate: '2026-12-24',
      label: '',
      updatedAt: at,
    }
    applyCommand(s, { type: 'absence.upsert', payload: { absence } })
    applyCommand(s, { type: 'absence.upsert', payload: { absence: { ...absence, label: 'Noël' } } })
    expect(s.absences).toEqual([{ ...absence, label: 'Noël' }])
    applyCommand(s, { type: 'absence.delete', payload: { id: 'x' } })
    const resource = {
      id: 'r',
      name: 'ENT',
      url: 'https://ent.example.fr',
      categoryId: null,
      description: '',
      favorite: false,
      position: 0,
      updatedAt: at,
    }
    applyCommand(s, { type: 'resource.upsert', payload: { resource } })
    const template = {
      id: 'm',
      title: 'Relance',
      subject: '',
      body: 'Bonjour',
      categoryId: null,
      favorite: false,
      position: 0,
      updatedAt: at,
    }
    applyCommand(s, { type: 'template.upsert', payload: { template } })
    expect([s.absences.length, s.resources.length, s.templates.length]).toEqual([0, 1, 1])
    applyCommand(s, { type: 'resource.delete', payload: { id: 'r' } })
    applyCommand(s, { type: 'template.delete', payload: { id: 'm' } })
    applyCommand(s, { type: 'recurrence.delete', payload: { id: 'none' } })
    expect([s.resources.length, s.templates.length]).toEqual([0, 0])
  })

  it('settings.set fusionne sans toucher aux autres réglages', () => {
    const s = state()
    applyCommand(s, { type: 'settings.set', payload: { settings: { autoLockMinutes: 5 } } })
    expect(s.settings).toEqual({ ...defaultSettings, autoLockMinutes: 5 })
  })
})
