/** What the desktop shell exposes (Tauri commands, `bridge.ts`); Rust does the file work. */
export interface AgendaDesktop {
  /** Content of agenda.json, `null` when there is none yet. */
  readData(): Promise<string | null>
  /** Atomic: written to agenda.json.tmp, then renamed. */
  writeData(json: string): Promise<void>
  /** Copies in the backup folder, newest first. */
  listBackups(): Promise<{ name: string; savedAt: string; size: number }[]>
  /** Into the folder of `settings.backup`; then keeps the `settings.backup.keep` newest. */
  writeBackup(name: string, json: string): Promise<void>
  readBackup(name: string): Promise<string>
  backupFolder(): Promise<string>
  /** Native folder dialog; `null` when cancelled. */
  chooseBackupFolder(): Promise<string | null>
  openBackupFolder(): Promise<void>
  /** Native open dialog; the chosen file's content, `null` when cancelled. */
  importFile(): Promise<string | null>
  /** http(s) links only, in the default browser. */
  openExternal(url: string): Promise<void>
  /** The shell waits for `cb` (5 s at most) before closing the window. */
  onBeforeQuit(cb: () => Promise<void>): void
  /** `desktop/package.json` version. */
  appVersion(): Promise<string>
  /** Called once a new version is downloaded, with its number. */
  onUpdateReady(cb: (version: string) => void): void
  /** Saves, quits and installs the downloaded version, which then starts. */
  restartToUpdate(): Promise<void>
}

declare global {
  interface Window {
    agendaDesktop?: AgendaDesktop
  }
}
