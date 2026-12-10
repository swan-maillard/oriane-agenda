import { mkdtemp, readFile, readdir, rm, writeFile, mkdir } from 'node:fs/promises'
import * as realFs from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createStorage, type FsLike } from '../storage'

let root = ''
let dataDir = ''
let backupDir = ''

beforeEach(async () => {
  root = await mkdtemp(join(tmpdir(), 'agenda-storage-'))
  dataDir = join(root, 'data')
  backupDir = join(root, 'Sauvegardes')
})
afterEach(() => rm(root, { recursive: true, force: true }))

const make = (extra: Partial<Parameters<typeof createStorage>[0]> = {}) =>
  createStorage({ dataDir, defaultBackupDir: backupDir, sleep: async () => undefined, ...extra })

describe('writeData / readData', () => {
  it('returns null before any write, then the content, creating the folder', async () => {
    const storage = make()
    expect(await storage.readData()).toBeNull()
    await storage.writeData('{"a":1}')
    expect(await storage.readData()).toBe('{"a":1}')
    expect(await readdir(dataDir)).toEqual(['agenda.json'])
  })

  it('keeps the previous good file as agenda.json.bak', async () => {
    const storage = make()
    await storage.writeData('{"v":1}')
    await storage.writeData('{"v":2}')
    expect(await readFile(join(dataDir, 'agenda.json.bak'), 'utf8')).toBe('{"v":1}')
  })

  it('does not overwrite a good .bak with a damaged file', async () => {
    const storage = make()
    await storage.writeData('{"v":1}')
    await storage.writeData('{"v":2}')
    await writeFile(join(dataDir, 'agenda.json'), '{broken')
    await storage.writeData('{"v":3}')
    expect(await readFile(join(dataDir, 'agenda.json.bak'), 'utf8')).toBe('{"v":1}')
  })

  it('retries a rename that fails with EPERM, then succeeds', async () => {
    let failures = 2
    const fs: FsLike = {
      ...realFs,
      rename: async (from, to) => {
        if (failures-- > 0) throw Object.assign(new Error('locked'), { code: 'EPERM' })
        return realFs.rename(from, to)
      },
    }
    const sleep = vi.fn((ms: number) => Promise.resolve(void ms))
    const storage = make({ fs, sleep })
    await storage.writeData('{"ok":true}')
    expect(await storage.readData()).toBe('{"ok":true}')
    expect(sleep.mock.calls.map((c) => c[0])).toEqual([25, 50])
  })

  it('gives up after 8 attempts, rejects and leaves no temp file', async () => {
    const rename = vi.fn(async () => {
      throw Object.assign(new Error('busy'), { code: 'EBUSY' })
    })
    const storage = make({ fs: { ...realFs, rename } })
    await expect(storage.writeData('{}')).rejects.toThrow('busy')
    expect(rename).toHaveBeenCalledTimes(8)
    expect(await readdir(dataDir)).toEqual([])
  })

  it('does not retry other errors', async () => {
    const rename = vi.fn(async () => {
      throw Object.assign(new Error('nope'), { code: 'ENOSPC' })
    })
    const storage = make({ fs: { ...realFs, rename } })
    await expect(storage.writeData('{}')).rejects.toThrow('nope')
    expect(rename).toHaveBeenCalledTimes(1)
  })

  it('keeps only the latest content queued behind a running write', async () => {
    const written: string[] = []
    const fs: FsLike = {
      ...realFs,
      rename: async (from, to) => {
        written.push(await realFs.readFile(from, 'utf8'))
        return realFs.rename(from, to)
      },
    }
    const storage = make({ fs })
    const all = Promise.all([
      storage.writeData('{"n":1}'),
      storage.writeData('{"n":2}'),
      storage.writeData('{"n":3}'),
    ])
    await all
    await storage.flush()
    expect(written).toEqual(['{"n":1}', '{"n":3}'])
    expect(await storage.readData()).toBe('{"n":3}')
  })

  it('rejects content that is not a string or too large', async () => {
    const storage = make()
    await expect(storage.writeData(42 as unknown as string)).rejects.toThrow()
    await expect(storage.writeData('x'.repeat(21 * 1024 * 1024))).rejects.toThrow('volumineux')
  })
})

describe('backups', () => {
  it('writes into the default folder, lists newest first, reads back', async () => {
    const storage = make()
    expect(await storage.listBackups()).toEqual([])
    await storage.writeBackup('agenda-2026-12-01.json', '{"d":1}')
    await new Promise((done) => setTimeout(done, 15))
    await storage.writeBackup('agenda-2026-12-02.json', '{"d":2}')
    const list = await storage.listBackups()
    expect(list.map((b) => b.name)).toEqual(['agenda-2026-12-02.json', 'agenda-2026-12-01.json'])
    expect(list[0]?.size).toBe(7)
    expect(await storage.readBackup('agenda-2026-12-01.json')).toBe('{"d":1}')
  })

  it('prunes dated copies to the newest 14 and leaves other files alone', async () => {
    const storage = make()
    await mkdir(backupDir, { recursive: true })
    await writeFile(join(backupDir, 'manuel.json'), '{}')
    await writeFile(join(backupDir, 'agenda-2026-11-30-avant-restauration.json'), '{}')
    await writeFile(join(backupDir, 'agenda-illisible-2026-11-30.json'), '{}')
    for (let day = 1; day <= 16; day++) {
      await storage.writeBackup(`agenda-2026-12-${String(day).padStart(2, '0')}.json`, '{}')
    }
    const names = (await readdir(backupDir)).sort()
    expect(names).toHaveLength(17)
    expect(names).toContain('manuel.json')
    expect(names).toContain('agenda-2026-11-30-avant-restauration.json')
    expect(names).toContain('agenda-illisible-2026-11-30.json')
    expect(names).not.toContain('agenda-2026-12-01.json')
    expect(names).not.toContain('agenda-2026-12-02.json')
    expect(names).toContain('agenda-2026-12-03.json')
  })

  it('uses the folder chosen in config.json', async () => {
    const storage = make()
    const chosen = join(root, 'ailleurs')
    await storage.setBackupFolder(chosen)
    expect(await storage.backupFolder()).toBe(chosen)
    await storage.writeBackup('agenda-2026-12-05.json', '{}')
    expect(await readdir(chosen)).toEqual(['agenda-2026-12-05.json'])
    expect(await make().backupFolder()).toBe(chosen)
  })

  it('falls back to the default folder when config.json is unreadable', async () => {
    await mkdir(dataDir, { recursive: true })
    await writeFile(join(dataDir, 'config.json'), '{oops')
    expect(await make().backupFolder()).toBe(backupDir)
  })

  it.each(['../evil.json', 'a/b.json', 'a\\b.json', 'note.txt', '.json', '', 'é.json'])(
    'rejects the name %j',
    async (name) => {
      const storage = make()
      await expect(storage.writeBackup(name, '{}')).rejects.toThrow('Nom')
      await expect(storage.readBackup(name)).rejects.toThrow('Nom')
    },
  )
  it('rejects a name that is not a string', async () => {
    await expect(make().readBackup(undefined as unknown as string)).rejects.toThrow('Nom')
  })
})
