import * as realFs from 'node:fs/promises'
import { join } from 'node:path'
import type { BackupFile } from './contract'
import { DAILY_BACKUP, MAX_BYTES, assertBackupName, assertJsonText } from './validation'

export const KEEP_BACKUPS = 14
const RETRYABLE = new Set(['EPERM', 'EBUSY', 'EACCES'])
const RENAME_ATTEMPTS = 8

export type FsLike = Pick<
  typeof realFs,
  'open' | 'rename' | 'readFile' | 'copyFile' | 'mkdir' | 'readdir' | 'stat' | 'unlink'
>

export interface StorageOptions {
  dataDir: string
  defaultBackupDir: string
  fs?: FsLike
  sleep?: (ms: number) => Promise<void>
  keep?: number
}

interface Waiter {
  resolve: () => void
  reject: (error: unknown) => void
}

const wait = (ms: number) => new Promise<void>((done) => setTimeout(done, ms))
const code = (error: unknown) => (error as NodeJS.ErrnoException | undefined)?.code

export function createStorage(options: StorageOptions) {
  const { dataDir, defaultBackupDir, fs = realFs, sleep = wait, keep = KEEP_BACKUPS } = options
  const dataFile = join(dataDir, 'agenda.json')
  const configFile = join(dataDir, 'config.json')

  async function readIfExists(path: string): Promise<string | null> {
    try {
      return await fs.readFile(path, 'utf8')
    } catch (error) {
      if (code(error) === 'ENOENT') return null
      throw error
    }
  }

  async function renameWithRetry(from: string, to: string): Promise<void> {
    let delay = 25
    for (let attempt = 1; ; attempt++) {
      try {
        await fs.rename(from, to)
        return
      } catch (error) {
        if (!RETRYABLE.has(code(error) ?? '') || attempt >= RENAME_ATTEMPTS) throw error
        await sleep(delay)
        delay = Math.min(delay * 2, 1000)
      }
    }
  }

  /** Same-folder temp file, fsync, then rename: a crash leaves the old or the new file whole. */
  async function writeAtomic(target: string, content: string): Promise<void> {
    const tmp = `${target}.tmp`
    const handle = await fs.open(tmp, 'w')
    try {
      await handle.writeFile(content, 'utf8')
      await handle.sync()
    } finally {
      await handle.close()
    }
    try {
      await renameWithRetry(tmp, target)
    } catch (error) {
      await fs.unlink(tmp).catch(() => undefined)
      throw error
    }
  }

  async function keepPreviousAsBackup(): Promise<void> {
    const current = await readIfExists(dataFile).catch(() => null)
    if (current === null) return
    try {
      JSON.parse(current)
    } catch {
      return // never replace a good .bak with a damaged file
    }
    await fs.copyFile(dataFile, `${dataFile}.bak`).catch(() => undefined)
  }

  let running: Promise<void> | null = null
  let pending: { json: string; waiters: Waiter[] } | null = null

  async function drain(): Promise<void> {
    while (pending) {
      const { json, waiters } = pending
      pending = null
      try {
        await fs.mkdir(dataDir, { recursive: true })
        await keepPreviousAsBackup()
        await writeAtomic(dataFile, json)
        waiters.forEach((w) => w.resolve())
      } catch (error) {
        waiters.forEach((w) => w.reject(error))
      }
    }
    running = null
  }

  /** Writes are serialised; while one runs, only the latest queued content is kept. */
  function writeData(json: string): Promise<void> {
    return new Promise<void>((resolve, reject) => {
      try {
        assertJsonText(json)
      } catch (error) {
        reject(error)
        return
      }
      const waiter = { resolve, reject }
      if (pending) {
        pending.json = json
        pending.waiters.push(waiter)
      } else {
        pending = { json, waiters: [waiter] }
      }
      running ??= drain()
    })
  }

  async function flush(): Promise<void> {
    while (running) await running
  }

  async function readData(): Promise<string | null> {
    return readIfExists(dataFile)
  }

  async function backupFolder(): Promise<string> {
    try {
      const parsed: unknown = JSON.parse((await readIfExists(configFile)) ?? '{}')
      const folder = (parsed as { backupFolder?: unknown } | null)?.backupFolder
      if (typeof folder === 'string' && folder) return folder
    } catch {
      /* unreadable config: fall back to the default folder */
    }
    return defaultBackupDir
  }

  async function setBackupFolder(folder: string): Promise<void> {
    await fs.mkdir(dataDir, { recursive: true })
    await writeAtomic(configFile, JSON.stringify({ backupFolder: folder }))
  }

  async function listBackups(): Promise<BackupFile[]> {
    const folder = await backupFolder()
    let names: string[]
    try {
      names = (await fs.readdir(folder)).filter((n) => /^[\w.-]+\.json$/.test(n))
    } catch (error) {
      if (code(error) === 'ENOENT') return []
      throw error
    }
    const files: BackupFile[] = []
    for (const name of names) {
      try {
        const info = await fs.stat(join(folder, name))
        if (info.isFile()) files.push({ name, savedAt: info.mtime.toISOString(), size: info.size })
      } catch {
        /* vanished meanwhile */
      }
    }
    return files.sort((a, b) => b.savedAt.localeCompare(a.savedAt) || b.name.localeCompare(a.name))
  }

  async function prune(folder: string): Promise<void> {
    const daily = (await fs.readdir(folder)).filter((n) => DAILY_BACKUP.test(n)).sort()
    for (const name of daily.slice(0, Math.max(0, daily.length - keep))) {
      await fs.unlink(join(folder, name)).catch(() => undefined)
    }
  }

  async function writeBackup(name: string, json: string): Promise<void> {
    assertBackupName(name)
    assertJsonText(json)
    const folder = await backupFolder()
    await fs.mkdir(folder, { recursive: true })
    await writeAtomic(join(folder, name), json)
    await prune(folder)
  }

  async function readBackup(name: string): Promise<string> {
    assertBackupName(name)
    const path = join(await backupFolder(), name)
    const info = await fs.stat(path)
    if (info.size > MAX_BYTES) throw new Error('Fichier trop volumineux')
    return fs.readFile(path, 'utf8')
  }

  return {
    dataFile,
    readData,
    writeData,
    flush,
    backupFolder,
    setBackupFolder,
    listBackups,
    writeBackup,
    readBackup,
  }
}

export type Storage = ReturnType<typeof createStorage>
