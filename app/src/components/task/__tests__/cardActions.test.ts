import type { Task } from '@oriane/domain'
import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { taskMoreItems, useTaskCardActions } from '@/composables/useTaskCardActions'
import { useTaskSheet } from '@/composables/useTaskSheet'
import { useDataStore } from '@/stores/data'
import { useTaskDialogs } from '../taskDialogs'

const dispatch = vi.fn()
vi.mock('@/data/commands', () => ({ dispatch: (...a: unknown[]) => dispatch(...a) }))

const task: Task = {
  id: 't1',
  title: 'Appeler l’étudiant',
  status: 'todo',
  priority: 'moderate',
  categoryId: null,
  plannedDate: '2026-12-14',
  slot: 'none',
  dueDate: null,
  description: '',
  subtasks: [],
  recurrenceId: null,
  occurrenceDate: null,
  slotRank: 0,
  priorityRank: null,
  createdAt: '2026-12-10T09:00:00.000Z',
  completedAt: null,
  deletedAt: null,
  updatedAt: '2026-12-10T09:00:00.000Z',
}

beforeEach(() => {
  setActivePinia(createPinia())
  useDataStore().tasks = [task]
  dispatch.mockClear()
  useTaskDialogs().close()
  useTaskSheet().close()
})

describe('useTaskCardActions', () => {
  it('ouvre la bonne petite fenêtre pour chaque action de case', () => {
    const card = useTaskCardActions()
    const dialogs = useTaskDialogs()
    for (const [call, kind] of [
      [card.onFollow, 'follow'],
      [card.onPostpone, 'postpone'],
      [card.onReminder, 'reminder'],
    ] as const) {
      call('t1')
      expect(dialogs.state).toMatchObject({ kind, taskId: 't1' })
    }
    card.onMore('t1', 'duplicate')
    expect(dialogs.state.kind).toBe('duplicate')
    card.onComplete('t1', false)
    expect(dialogs.state.kind).toBe('reopen')
  })

  it('ouvre la fiche par le corps de la case ou une entrée inconnue du menu', () => {
    const card = useTaskCardActions()
    card.onOpen('t1')
    expect(useTaskSheet().state.current).toEqual({ mode: 'edit', taskId: 't1' })
    useTaskSheet().close()
    card.onMore('t1')
    expect(useTaskSheet().state.current).toEqual({ mode: 'edit', taskId: 't1' })
  })

  it('termine et met à la corbeille sans fenêtre', () => {
    const card = useTaskCardActions()
    card.onComplete('t1', true)
    expect(dispatch).toHaveBeenCalledWith('task.upsert', expect.anything())
    card.onMore('t1', 'delete')
    expect(dispatch).toHaveBeenCalledWith('task.delete', expect.objectContaining({ id: 't1' }))
    expect(useTaskDialogs().state.kind).toBeNull()
  })

  it('propose « Rouvrir » seulement pour une tâche terminée', () => {
    expect(taskMoreItems({ status: 'todo' }).map((i) => i.id)).toEqual(['duplicate', 'delete'])
    expect(taskMoreItems({ status: 'done' }).map((i) => i.id)).toEqual([
      'reopen',
      'duplicate',
      'delete',
    ])
  })
})
