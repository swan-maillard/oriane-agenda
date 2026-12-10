import { afterEach, describe, expect, it, vi } from 'vitest'
import { useDataStore } from '@/stores/data'
import { backupName, dailyBackup, startEmpty } from '../backups'
import { dispatch } from '../commands'
import { backups } from '../queries'
import { openData } from '../session'
import { DATA_KEY } from '../storage'
import { makeTask, NOW, readyStore, setupData, teardownData, written } from './harness'

afterEach(teardownData)

describe('copies de sauvegarde', () => {
  it('nomme la copie du jour et la copie manuelle à l’heure de Paris', () => {
    expect(backupName(NOW, false)).toBe('agenda-2026-12-10.json')
    expect(backupName(NOW, true)).toBe('agenda-2026-12-10-1000.json')
  })

  it('fait une seule copie automatique par jour', async () => {
    const storage = setupData()
    readyStore()
    const copy = vi.spyOn(storage, 'writeBackup')
    await dailyBackup()
    await dailyBackup(new Date('2026-12-10T17:00:00Z'))
    expect(copy).toHaveBeenCalledTimes(1)
    await dailyBackup(new Date('2026-12-11T07:00:00Z'))
    expect((await backups.list()).map((b) => b.name)).toEqual([
      'agenda-2026-12-11.json',
      'agenda-2026-12-10.json',
    ])
  })

  it('garde les `keep` copies les plus récentes', async () => {
    setupData({ settings: { ...useDataStore().settings, backup: { folder: null, keep: 2 } } })
    await openData()
    for (const day of ['11', '12', '13']) await dailyBackup(new Date(`2026-12-${day}T08:00:00Z`))
    const names = (await backups.list()).map((b) => b.name)
    expect(names).toEqual(['agenda-2026-12-13.json', 'agenda-2026-12-12.json'])
  })

  it('signale un échec de copie sans bloquer', async () => {
    const storage = setupData()
    const data = readyStore()
    vi.spyOn(storage, 'writeBackup').mockRejectedValue(new Error('offline'))
    await dailyBackup()
    expect(data.backupStatus.lastError).toMatch(/Sauvegarde impossible/)
  })

  it('restaure une copie après une copie de sécurité de l’état actuel', async () => {
    const storage = setupData()
    const data = readyStore()
    const first = makeTask({ title: 'Avant' })
    dispatch('task.upsert', { task: first, events: [] })
    const saved = await backups.create()
    const second = makeTask({ title: 'Après' })
    dispatch('task.upsert', { task: second, events: [] })
    vi.setSystemTime(new Date('2026-12-10T09:30:00Z'))
    await backups.restore(saved.name)
    expect(data.tasks.map((t) => t.title)).toEqual(['Avant'])
    expect(written(storage).tasks.map((t) => t.title)).toEqual(['Avant'])
    const safety = (await backups.list()).find((b) => b.name.includes('avant-restauration'))
    const kept = JSON.parse(await storage.readBackup(safety!.name)) as { tasks: unknown[] }
    expect(kept.tasks).toHaveLength(2)
  })

  it('refuse une copie illisible sans rien changer', async () => {
    const storage = setupData()
    const data = readyStore()
    dispatch('task.upsert', { task: makeTask(), events: [] })
    await storage.writeBackup('agenda-abime.json', '{')
    await expect(backups.restore('agenda-abime.json')).rejects.toThrow(/lisible/)
    expect(data.tasks).toHaveLength(1)
  })

  it('met un fichier illisible de côté avant de repartir de zéro', async () => {
    const storage = setupData('pas du json')
    await openData()
    await startEmpty()
    const data = useDataStore()
    expect(data.status).toBe('ready')
    const aside = (await backups.list()).find((b) => b.name.startsWith('agenda-illisible-'))
    expect(await storage.readBackup(aside!.name)).toBe('pas du json')
    expect(written(storage).version).toBe(1)
    expect(storage.map.get(DATA_KEY)).not.toBe('pas du json')
  })

  it('laisse le bureau seul maître du dossier : choisir un dossier ne touche pas aux réglages', async () => {
    const storage = setupData()
    const data = readyStore()
    vi.spyOn(storage, 'chooseBackupFolder').mockResolvedValue('D:\\Copies')
    const before = { ...data.settings.backup }
    expect(await backups.chooseFolder()).toBe('D:\\Copies')
    expect(data.settings.backup).toEqual(before)
  })
})
