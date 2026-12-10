import type { AgendaDesktop } from './desktop'

export type BackupInfo = Awaited<ReturnType<AgendaDesktop['listBackups']>>[number]

/** Where the data file and its copies live: the desktop app, the browser, or memory (tests). */
export interface Storage {
  readonly kind: 'desktop' | 'browser' | 'memory'
  read(): Promise<string | null>
  write(json: string): Promise<void>
  listBackups(): Promise<BackupInfo[]>
  writeBackup(name: string, json: string): Promise<void>
  readBackup(name: string): Promise<string>
  backupFolder(): Promise<string>
  chooseBackupFolder(): Promise<string | null>
  openBackupFolder(): Promise<void>
  importFile(): Promise<string | null>
  openExternal(url: string): Promise<void>
  onBeforeQuit(cb: () => Promise<void>): void
}
