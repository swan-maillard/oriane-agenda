import type { Task, TaskEvent } from '@oriane/domain'
import { createPinia, setActivePinia } from 'pinia'
import { vi } from 'vitest'
import { useDataStore } from '@/stores/data'
import { emptyFile, serializeFile, type AgendaFile } from '../file'
import { resetSave } from '../save'
import { resetOpening } from '../session'
import { DATA_KEY, memoryStorage, setStorage, type MemoryStorage } from '../storage'

export const NOW = new Date('2026-12-10T09:00:00Z')

/** Fake clock, fresh Pinia, an empty memory storage (or one holding `file`). */
export function setupData(file?: Partial<AgendaFile> | string): MemoryStorage {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'setInterval', 'Date'] })
  vi.setSystemTime(NOW)
  setActivePinia(createPinia())
  resetSave()
  resetOpening()
  const storage = memoryStorage()
  if (file !== undefined) {
    storage.map.set(
      DATA_KEY,
      typeof file === 'string' ? file : serializeFile({ ...emptyFile(NOW), ...file }),
    )
  }
  setStorage(storage)
  return storage
}

export function teardownData(): void {
  resetSave()
  setStorage(null)
  vi.useRealTimers()
}

/** The data file as written in the storage. */
export function written(storage: MemoryStorage): AgendaFile {
  return JSON.parse(storage.map.get(DATA_KEY) ?? 'null') as AgendaFile
}

/** Puts a ready, empty agenda in memory without going through the storage. */
export function readyStore() {
  const data = useDataStore()
  data.adopt(emptyFile(NOW))
  return data
}

export function makeTask(over: Partial<Task> = {}): Task {
  return {
    id: crypto.randomUUID(),
    title: 'Relancer la scolarité',
    status: 'todo',
    priority: 'moderate',
    categoryId: null,
    plannedDate: null,
    slot: 'none',
    dueDate: null,
    description: '',
    subtasks: [],
    recurrenceId: null,
    occurrenceDate: null,
    slotRank: 0,
    priorityRank: null,
    createdAt: NOW.toISOString(),
    completedAt: null,
    deletedAt: null,
    updatedAt: NOW.toISOString(),
    ...over,
  }
}

export function makeEvent(taskId: string, over: Partial<TaskEvent> = {}): TaskEvent {
  return {
    id: crypto.randomUUID(),
    taskId,
    type: 'comment',
    at: NOW.toISOString(),
    data: {},
    comment: null,
    undone: false,
    ...over,
  }
}
