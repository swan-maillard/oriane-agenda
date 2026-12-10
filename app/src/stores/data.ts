import { createWorkCalendar, defaultSettings, todayIn } from '@oriane/domain'
import type {
  Absence,
  ActionContext,
  Category,
  MessageTemplate,
  Recurrence,
  ResourceLink,
  Settings,
  Task,
  TaskEvent,
} from '@oriane/domain'
import { defineStore } from 'pinia'
import { computed, ref, shallowRef } from 'vue'
import {
  emptyFile,
  FILE_VERSION,
  parseFile,
  UnreadableFileError,
  type AgendaFile,
  type LockRecord,
} from '@/data/file'
import { getStorage } from '@/data/storage'
import { keepBeforeUpgrade } from '@/data/upgrade'

export interface BackupStatus {
  /** Instant of the newest copy, `null` when there is none. */
  lastBackupAt: string | null
  /** French sentence when the last copy failed. */
  lastError: string | null
}

const UPGRADE_COPY_FAILED =
  'Copie avant mise à jour impossible : le dossier de sauvegarde ne répond pas.'

/**
 * `error`: the file cannot be opened, or (`unreadableRaw` set) it is there but cannot be read.
 * Nothing is written to the file until the status is `ready` again.
 */
export type LoadStatus = 'idle' | 'loading' | 'ready' | 'error'

export const useDataStore = defineStore('data', () => {
  // Shallow: thousands of tasks and events stay plain objects; `applyCommand` replaces a list
  // (and a changed item) instead of mutating it, which is what triggers the views.
  const tasks = shallowRef<Task[]>([])
  const events = shallowRef<TaskEvent[]>([])
  const categories = shallowRef<Category[]>([])
  const recurrences = shallowRef<Recurrence[]>([])
  const absences = shallowRef<Absence[]>([])
  const resources = shallowRef<ResourceLink[]>([])
  const templates = shallowRef<MessageTemplate[]>([])
  const settings = ref<Settings>(structuredClone(defaultSettings))
  const lock = ref<LockRecord | null>(null)
  const backupStatus = ref<BackupStatus>({ lastBackupAt: null, lastError: null })
  const status = ref<LoadStatus>('idle')
  const loadError = ref<string | null>(null)
  /** Content of a file that could not be read, kept to set it aside. */
  const unreadableRaw = ref<string | null>(null)
  /** Instant of the last successful write of the file. */
  const lastSavedAt = ref<string | null>(null)
  /** French sentence while the file cannot be written; shown discreetly. */
  const saveError = ref<string | null>(null)

  const calendar = computed(() => createWorkCalendar(settings.value, absences.value))
  const tasksById = computed(() => new Map(tasks.value.map((t) => [t.id, t])))

  /** Fresh context for a domain action: the clock and ids are read at call time. */
  function ctx(): ActionContext {
    const now = new Date()
    return {
      now,
      today: todayIn(now),
      newId: () => crypto.randomUUID(),
      categories: categories.value,
    }
  }

  /** Puts a whole file in memory (start, restore, start empty). */
  function adopt(file: AgendaFile): void {
    tasks.value = file.tasks
    events.value = file.events
    categories.value = file.categories
    recurrences.value = file.recurrences
    absences.value = file.absences
    resources.value = file.resources
    templates.value = file.templates
    settings.value = file.settings
    lock.value = file.lock
    unreadableRaw.value = null
    status.value = 'ready'
  }

  function toFile(now = new Date()): AgendaFile {
    return {
      version: FILE_VERSION,
      savedAt: now.toISOString(),
      tasks: tasks.value,
      events: events.value,
      categories: categories.value,
      recurrences: recurrences.value,
      absences: absences.value,
      resources: resources.value,
      templates: templates.value,
      settings: settings.value,
      lock: lock.value,
    }
  }

  /** Reads the file; none yet = an empty agenda. */
  async function load(): Promise<void> {
    status.value = 'loading'
    loadError.value = null
    let raw: string | null
    try {
      raw = await getStorage().read()
    } catch (e) {
      loadError.value = e instanceof Error ? e.message : String(e)
      status.value = 'error'
      throw e
    }
    if (raw === null) return adopt(emptyFile())
    try {
      await keepBeforeUpgrade(raw)
    } catch {
      backupStatus.value.lastError = UPGRADE_COPY_FAILED
    }
    try {
      adopt(parseFile(raw))
    } catch (e) {
      if (!(e instanceof UnreadableFileError)) throw e
      unreadableRaw.value = raw
      loadError.value = e.message
      status.value = 'error'
    }
  }

  function reset(): void {
    adopt(emptyFile())
    status.value = 'idle'
    loadError.value = null
    lastSavedAt.value = null
    saveError.value = null
    backupStatus.value = { lastBackupAt: null, lastError: null }
  }

  return {
    tasks,
    events,
    categories,
    recurrences,
    absences,
    resources,
    templates,
    settings,
    lock,
    backupStatus,
    status,
    loadError,
    unreadableRaw,
    lastSavedAt,
    saveError,
    calendar,
    tasksById,
    ctx,
    adopt,
    toFile,
    load,
    reset,
  }
})
