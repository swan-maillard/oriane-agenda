import { todayIn, timeIn } from '@oriane/domain'
import { useDataStore } from '@/stores/data'
import { emptyFile, parseFile, serializeFile, type AgendaFile } from './file'
import { flushSave, scheduleSave } from './save'
import { getStorage, type BackupInfo } from './storage'

export const BACKUP_FAILED = 'Sauvegarde impossible : le dossier de sauvegarde ne répond pas.'
export const BACKUP_UNREADABLE = "Cette copie n'est pas un fichier d'agenda lisible."

const pad = (n: number): string => String(n).padStart(2, '0')

/** `agenda-AAAA-MM-JJ.json`, plus `-HHmm` for a manual copy (Paris time). */
export function backupName(now: Date, manual: boolean): string {
  const day = todayIn(now)
  if (!manual) return `agenda-${day}.json`
  const { hour, minute } = timeIn(now)
  return `agenda-${day}-${pad(hour)}${pad(minute)}.json`
}

async function refreshStatus(): Promise<BackupInfo[]> {
  const list = await getStorage().listBackups()
  useDataStore().backupStatus.lastBackupAt = list[0]?.savedAt ?? null
  return list
}

async function copy(name: string, json: string): Promise<BackupInfo> {
  const data = useDataStore()
  try {
    await getStorage().writeBackup(name, json)
    data.backupStatus.lastError = null
  } catch (e) {
    data.backupStatus.lastError = BACKUP_FAILED
    throw e
  }
  const list = await refreshStatus()
  return list.find((b) => b.name === name) ?? { name, savedAt: new Date().toISOString(), size: 0 }
}

/** A copy of the current data, as it is in memory. */
export function createBackup(now = new Date(), manual = true): Promise<BackupInfo> {
  return copy(backupName(now, manual), serializeFile(useDataStore().toFile(now)))
}

/** At start: one automatic copy a day. Never throws; a failure shows in `backupStatus`. */
export async function dailyBackup(now = new Date()): Promise<void> {
  try {
    const list = await refreshStatus()
    const name = backupName(now, false)
    if (!list.some((b) => b.name === name)) await createBackup(now, false)
  } catch {
    useDataStore().backupStatus.lastError = BACKUP_FAILED
  }
}

/** Sets an unreadable file aside, so starting again never loses it. */
export function keepUnreadable(raw: string, now = new Date()): Promise<BackupInfo> {
  return copy(`agenda-illisible-${backupName(now, true).slice('agenda-'.length)}`, raw)
}

function check(raw: string): AgendaFile {
  try {
    return parseFile(raw)
  } catch {
    throw new Error(BACKUP_UNREADABLE)
  }
}

/**
 * Replaces the data with a copy, after a safety copy of what is replaced. The current PIN is
 * kept when there is one: restoring never changes how the agenda opens.
 */
async function replaceWith(file: AgendaFile, now: Date): Promise<void> {
  const data = useDataStore()
  if (data.status === 'ready') {
    const safety = backupName(now, true).replace('.json', '-avant-restauration.json')
    await copy(safety, serializeFile(data.toFile(now)))
  } else if (data.unreadableRaw !== null) await keepUnreadable(data.unreadableRaw, now)
  data.adopt({ ...file, lock: data.lock ?? file.lock })
  scheduleSave()
  await flushSave()
}

export async function restoreBackup(name: string, now = new Date()): Promise<void> {
  const file = check(await getStorage().readBackup(name))
  await replaceWith(file, now)
}

/** « Importer un fichier » : `false` when the dialog was cancelled. */
export async function importBackup(now = new Date()): Promise<boolean> {
  const raw = await getStorage().importFile()
  if (raw === null) return false
  await replaceWith(check(raw), now)
  return true
}

export function listBackups(): Promise<BackupInfo[]> {
  return refreshStatus()
}

/** Unreadable file: set it aside, then start with an empty agenda. */
export async function startEmpty(now = new Date()): Promise<void> {
  await replaceWith(emptyFile(now), now)
}
