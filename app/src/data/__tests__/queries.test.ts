import { afterEach, describe, expect, it } from 'vitest'
import { dispatch } from '../commands'
import { eventsBetween, searchTasks, taskEvents } from '../queries'
import { makeEvent, makeTask, readyStore, setupData, teardownData } from './harness'

afterEach(teardownData)

function seed() {
  setupData()
  readyStore()
  const a = makeTask({ title: 'Jury de master', updatedAt: '2026-12-09T10:00:00.000Z' })
  const b = makeTask({
    title: 'Conventions de stage',
    subtasks: [{ id: 's', title: 'Vérifier les signatures', done: false }],
    updatedAt: '2026-12-10T08:00:00.000Z',
  })
  const c = makeTask({ title: 'Ancien dossier', deletedAt: '2026-12-08T10:00:00.000Z' })
  const comment = makeEvent(a.id, { comment: 'Relancé le secrétariat', at: '2026-12-09T10:00:00Z' })
  const created = makeEvent(a.id, { type: 'created', at: '2026-12-07T08:00:00Z' })
  dispatch('task.upsert', { task: a, events: [comment, created] })
  dispatch('task.upsert', { task: b, events: [] })
  dispatch('task.upsert', { task: c, events: [] })
  return { a, b, c, comment, created }
}

describe('recherche', () => {
  it('trouve un commentaire sans tenir compte des accents ni de la casse', async () => {
    const { a } = seed()
    const page = await searchTasks({ text: 'RELANCE secretariat' })
    expect(page).toEqual({ items: [a], total: 1 })
  })

  it('cherche aussi dans les sous-tâches', async () => {
    const { b } = seed()
    expect((await searchTasks({ text: 'signatures' })).items).toEqual([b])
  })

  it('laisse la corbeille de côté, sauf avec deleted', async () => {
    const { c } = seed()
    expect((await searchTasks({})).total).toBe(2)
    expect((await searchTasks({}, { deleted: '1' })).items).toEqual([c])
    const all = await searchTasks({}, { deleted: 'all', limit: 2 })
    expect(all.total).toBe(3)
    expect(all.items).toHaveLength(2)
  })

  it("rend l'historique d'une tâche et les événements d'une période, dans l'ordre", async () => {
    const { a, comment, created } = seed()
    expect(await taskEvents(a.id)).toEqual([created, comment])
    expect(await eventsBetween('2026-12-09', '2026-12-09')).toEqual([comment])
  })
})
