import { invoke, isTauri } from '@tauri-apps/api/core'
import { listen } from '@tauri-apps/api/event'
import type { AgendaDesktop } from './desktop'

/** The Rust commands of `desktop/src/lib.rs`, behind the same interface as before. */
export function tauriBridge(): AgendaDesktop {
  return {
    readData: () => invoke('read_data'),
    writeData: (json) => invoke('write_data', { json }),
    listBackups: () => invoke('list_backups'),
    writeBackup: (name, json) => invoke('write_backup', { name, json }),
    readBackup: (name) => invoke('read_backup', { name }),
    backupFolder: () => invoke('backup_folder'),
    chooseBackupFolder: () => invoke('choose_backup_folder'),
    openBackupFolder: () => invoke('open_backup_folder'),
    importFile: () => invoke('import_file'),
    openExternal: (url) => invoke('open_external', { url }),
    onBeforeQuit: (cb) => {
      void listen('agenda:before-quit-request', () => {
        void cb()
          .catch(() => undefined)
          .finally(() => invoke('before_quit_done'))
      }).then(() => invoke('before_quit_register'))
    },
    appVersion: () => invoke('app_version'),
    onUpdateReady: (cb) => {
      void listen<string>('agenda:update-ready', (event) => cb(event.payload)).then(async () => {
        // A version downloaded before the page listened.
        const ready = await invoke<string | null>('update_ready_version')
        if (ready) cb(ready)
      })
    },
    restartToUpdate: () => invoke('restart_to_update'),
  }
}

/** The desktop bridge in the Tauri window, created once; `undefined` in the browser. */
export function desktopBridge(): AgendaDesktop | undefined {
  if (!window.agendaDesktop && isTauri()) window.agendaDesktop = tauriBridge()
  return window.agendaDesktop
}
