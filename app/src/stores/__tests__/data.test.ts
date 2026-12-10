import { defaultSettings, type Recurrence } from '@oriane/domain'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { makeTask, NOW, setupData, teardownData, written } from '@/data/__tests__/harness'
import { flushSave } from '@/data/save'
import { openData } from '@/data/session'
import { DATA_KEY } from '@/data/storage'
import { useDataStore } from '../data'

const rule: Recurrence = {
  id: '6f1c9a52-3b7e-4d0a-9c11-2f5a8e7b4d10',
  template: {
    title: 'Point hebdo',
    description: '',
    priority: 'moderate',
    categoryId: null,
    slot: 'none',
    subtasks: [],
  },
  frequency: 'weekly',
  weekdays: [4],
  monthDay: null,
  startDate: '2026-12-01',
  endDate: null,
  nonWorkingRule: 'postpone',
  pausedFrom: null,
  pausedUntil: null,
  createdAt: '2026-12-01T08:00:00.000Z',
  updatedAt: '2026-12-01T08:00:00.000Z',
}

afterEach(teardownData)

describe('ouverture du fichier', () => {
  it('part d’un agenda vide avec les réglages par défaut quand il n’y a pas de fichier', async () => {
    setupData()
    await openData()
    const data = useDataStore()
    expect(data.status).toBe('ready')
    expect(data.settings).toEqual(defaultSettings)
    expect(data.lock).toBeNull()
  })

  it('complète les réglages d’un fichier plus ancien', async () => {
    setupData(JSON.stringify({ version: 1, tasks: [], settings: { density: 'compact' } }))
    await openData()
    const data = useDataStore()
    expect(data.settings).toEqual({ ...defaultSettings, density: 'compact' })
    expect(data.calendar.isWorkday('2026-12-12')).toBe(false)
  })

  it.each([
    ['pas du JSON', '{"version": 1, "tasks": ['],
    ['une version future', JSON.stringify({ version: 99 })],
    ['sans version', JSON.stringify({ tasks: [] })],
    ['une liste abîmée', JSON.stringify({ version: 1, tasks: {} })],
  ])('ne réécrit jamais un fichier illisible (%s)', async (_, raw) => {
    const storage = setupData(raw)
    await openData()
    const data = useDataStore()
    expect(data.status).toBe('error')
    expect(data.unreadableRaw).toBe(raw)
    data.settings.autoLockMinutes = 1
    await flushSave()
    await vi.advanceTimersByTimeAsync(60_000)
    expect(storage.map.get(DATA_KEY)).toBe(raw)
  })

  it('vide la corbeille de plus de 30 jours et matérialise les occurrences une fois', async () => {
    const old = makeTask({ deletedAt: '2026-11-01T10:00:00.000Z' })
    const recent = makeTask({ deletedAt: '2026-12-01T10:00:00.000Z' })
    const storage = setupData({ tasks: [old, recent], recurrences: [rule] })
    await openData()
    await openData()
    const data = useDataStore()
    expect(data.tasksById.has(old.id)).toBe(false)
    const occurrences = data.tasks.filter((t) => t.recurrenceId === rule.id)
    expect(occurrences.map((t) => t.plannedDate)).toContain('2026-12-10')
    expect(new Set(occurrences.map((t) => t.id)).size).toBe(occurrences.length)
    await flushSave()
    expect(written(storage).tasks.map((t) => t.id)).not.toContain(old.id)
  })

  it("fournit un contexte avec l'heure, le jour de Paris et des ids uniques", () => {
    setupData()
    const ctx = useDataStore().ctx()
    expect(ctx.now).toEqual(NOW)
    expect(ctx.today).toBe('2026-12-10')
    expect(ctx.newId()).not.toBe(ctx.newId())
  })
})
