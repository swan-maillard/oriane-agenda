import { timeIn, todayIn } from '@oriane/domain'
import { FILE_VERSION } from './file'
import { getStorage } from './storage'

const pad = (n: number): string => String(n).padStart(2, '0')

/** `agenda-avant-mise-a-jour-AAAA-MM-JJ-HHmm.json` (Paris time); never pruned. */
export function upgradeBackupName(now: Date): string {
  const { hour, minute } = timeIn(now)
  return `agenda-avant-mise-a-jour-${todayIn(now)}-${pad(hour)}${pad(minute)}.json`
}

/** The `version` a stored file declares, `null` when it declares none. */
export function storedVersion(raw: string): number | null {
  try {
    const version = (JSON.parse(raw) as { version?: unknown } | null)?.version
    return typeof version === 'number' ? version : null
  } catch {
    return null
  }
}

/**
 * Before a new version of the app converts an older file, the file is copied as it was.
 * `true` when a copy was written.
 */
export async function keepBeforeUpgrade(
  raw: string,
  now = new Date(),
  current = FILE_VERSION,
): Promise<boolean> {
  const version = storedVersion(raw)
  if (version === null || version < 1 || version >= current) return false
  await getStorage().writeBackup(upgradeBackupName(now), raw)
  return true
}
