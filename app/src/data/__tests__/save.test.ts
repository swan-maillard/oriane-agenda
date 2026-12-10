import { afterEach, describe, expect, it, vi } from 'vitest'
import { useTaskActions } from '@/composables/useTaskActions'
import { useUndo } from '@/composables/useUndo'
import { useDataStore } from '@/stores/data'
import { dispatch } from '../commands'
import { flushSave, SAVE_DELAY_MS, SAVE_FAILED } from '../save'
import { DATA_KEY } from '../storage'
import { makeTask, readyStore, setupData, teardownData, written } from './harness'

afterEach(() => {
  useUndo().dismiss()
  teardownData()
})

describe('enregistrement', () => {
  it('écrit le fichier une fois, 300 ms après le dernier changement', async () => {
    const storage = setupData()
    readyStore()
    const write = vi.spyOn(storage, 'write')
    dispatch('task.upsert', { task: makeTask(), events: [] })
    await vi.advanceTimersByTimeAsync(200)
    dispatch('task.upsert', { task: makeTask(), events: [] })
    await vi.advanceTimersByTimeAsync(SAVE_DELAY_MS - 1)
    expect(write).not.toHaveBeenCalled()
    await vi.advanceTimersByTimeAsync(1)
    expect(write).toHaveBeenCalledTimes(1)
    expect(written(storage).tasks).toHaveLength(2)
    expect(useDataStore().lastSavedAt).toBe(new Date().toISOString())
  })

  it('écrit tout de suite à la fermeture, sans attendre le délai', async () => {
    const storage = setupData()
    readyStore()
    dispatch('settings.set', { settings: { autoLockMinutes: 5 } })
    await flushSave()
    expect(written(storage).settings.autoLockMinutes).toBe(5)
  })

  it("n'écrit rien tant que le fichier n'est pas chargé", async () => {
    const storage = setupData()
    dispatch('settings.set', { settings: { autoLockMinutes: 5 } })
    await flushSave()
    expect(storage.map.has(DATA_KEY)).toBe(false)
  })

  it('signale un échec discrètement et réessaie seul', async () => {
    const storage = setupData()
    const data = readyStore()
    const write = vi.spyOn(storage, 'write').mockRejectedValueOnce(new Error('disk'))
    dispatch('task.upsert', { task: makeTask(), events: [] })
    await flushSave()
    expect(data.saveError).toBe(SAVE_FAILED)
    await vi.advanceTimersByTimeAsync(10_000)
    expect(write).toHaveBeenCalledTimes(2)
    expect(data.saveError).toBeNull()
  })
})

describe('annuler', () => {
  it("remet la tâche d'avant et marque ses événements annulés", async () => {
    const storage = setupData()
    const data = readyStore()
    const actions = useTaskActions()
    const created = actions.createTask({ title: 'Relancer la scolarité' })
    if ('error' in created) throw new Error(created.error)
    const done = actions.completeTask(created.task.id)
    if ('error' in done) throw new Error(done.error)
    expect(data.tasksById.get(created.task.id)?.status).toBe('done')
    useUndo().undo()
    expect(data.tasksById.get(created.task.id)?.status).toBe('todo')
    const undone = data.events.filter((e) => e.undone).map((e) => e.id)
    expect(undone).toEqual(done.events.map((e) => e.id))
    await flushSave()
    expect(written(storage).events.filter((e) => e.undone)).toHaveLength(undone.length)
  })

  it('expire au bout de 8 secondes', async () => {
    setupData()
    readyStore()
    const actions = useTaskActions()
    const created = actions.createTask({ title: 'Relancer' })
    if ('error' in created) throw new Error(created.error)
    actions.completeTask(created.task.id)
    expect(useUndo().canUndo.value).toBe(true)
    await vi.advanceTimersByTimeAsync(8000)
    expect(useUndo().canUndo.value).toBe(false)
  })

  it("rend l'erreur du domaine quand une règle refuse, sans rien changer", () => {
    setupData()
    const data = readyStore()
    expect(useTaskActions().createTask({ title: '  ' })).toEqual({ error: 'title_required' })
    expect(data.tasks).toEqual([])
  })
})
