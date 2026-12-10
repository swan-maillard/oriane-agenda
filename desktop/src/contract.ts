/** The API the preload exposes as `window.agendaDesktop`. Keep identical to the app's copy. */
export interface BackupFile {
  name: string
  savedAt: string
  size: number
}

export interface AgendaDesktop {
  readData(): Promise<string | null>
  writeData(json: string): Promise<void>
  listBackups(): Promise<BackupFile[]>
  writeBackup(name: string, json: string): Promise<void>
  readBackup(name: string): Promise<string>
  backupFolder(): Promise<string>
  chooseBackupFolder(): Promise<string | null>
  openBackupFolder(): Promise<void>
  importFile(): Promise<string | null>
  openExternal(url: string): Promise<void>
  onBeforeQuit(cb: () => Promise<void>): void
  appVersion(): Promise<string>
  /** Called once a new version is downloaded, with its number. */
  onUpdateReady(cb: (version: string) => void): void
  /** Saves, quits and installs the downloaded version, which then starts. */
  restartToUpdate(): Promise<void>
}

/** IPC channel names, shared by main and preload. */
export const channels = {
  readData: 'agenda:readData',
  writeData: 'agenda:writeData',
  listBackups: 'agenda:listBackups',
  writeBackup: 'agenda:writeBackup',
  readBackup: 'agenda:readBackup',
  backupFolder: 'agenda:backupFolder',
  chooseBackupFolder: 'agenda:chooseBackupFolder',
  openBackupFolder: 'agenda:openBackupFolder',
  importFile: 'agenda:importFile',
  openExternal: 'agenda:openExternal',
  beforeQuitRegister: 'agenda:beforeQuitRegister',
  beforeQuitRequest: 'agenda:beforeQuitRequest',
  beforeQuitDone: 'agenda:beforeQuitDone',
  appVersion: 'agenda:appVersion',
  updateRegister: 'agenda:updateRegister',
  updateReady: 'agenda:updateReady',
  restartToUpdate: 'agenda:restartToUpdate',
} as const
