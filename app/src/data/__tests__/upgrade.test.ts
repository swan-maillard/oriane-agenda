import { afterEach, describe, expect, it, vi } from 'vitest'
import { useDataStore } from '@/stores/data'
import { emptyFile, FILE_VERSION } from '../file'
import { keepBeforeUpgrade, storedVersion, upgradeBackupName } from '../upgrade'
import { NOW, setupData, teardownData } from './harness'

afterEach(teardownData)

const raw = (version: unknown) => JSON.stringify({ ...emptyFile(NOW), version })

describe('copie avant mise à jour', () => {
  it('nomme la copie à la date et l’heure de Paris, hors des copies du jour', () => {
    expect(upgradeBackupName(NOW)).toBe('agenda-avant-mise-a-jour-2026-12-10-1000.json')
  })

  it('lit la version déclarée par le fichier', () => {
    expect(storedVersion(raw(3))).toBe(3)
    expect(storedVersion(raw('1'))).toBeNull()
    expect(storedVersion('pas du json')).toBeNull()
    expect(storedVersion('null')).toBeNull()
  })

  it('copie tel quel un fichier plus ancien avant sa conversion', async () => {
    const storage = setupData()
    const old = raw(1)
    await expect(keepBeforeUpgrade(old, NOW, 2)).resolves.toBe(true)
    expect(await storage.readBackup('agenda-avant-mise-a-jour-2026-12-10-1000.json')).toBe(old)
  })

  it('ne copie rien pour un fichier à jour, plus récent ou sans version', async () => {
    const storage = setupData()
    const copy = vi.spyOn(storage, 'writeBackup')
    await keepBeforeUpgrade(raw(2), NOW, 2)
    await keepBeforeUpgrade(raw(3), NOW, 2)
    await keepBeforeUpgrade(raw(0), NOW, 2)
    await keepBeforeUpgrade('{', NOW, 2)
    expect(copy).not.toHaveBeenCalled()
  })

  it('au démarrage, un fichier à la version courante ne laisse aucune copie', async () => {
    const storage = setupData(raw(FILE_VERSION))
    const copy = vi.spyOn(storage, 'writeBackup')
    await useDataStore().load()
    expect(useDataStore().status).toBe('ready')
    expect(copy).not.toHaveBeenCalled()
  })
})
