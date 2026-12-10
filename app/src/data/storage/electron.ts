import type { AgendaDesktop } from './desktop'
import type { Storage } from './types'

export function desktopStorage(bridge: AgendaDesktop): Storage {
  return {
    kind: 'desktop',
    read: () => bridge.readData(),
    write: (json) => bridge.writeData(json),
    listBackups: () => bridge.listBackups(),
    writeBackup: (name, json) => bridge.writeBackup(name, json),
    readBackup: (name) => bridge.readBackup(name),
    backupFolder: () => bridge.backupFolder(),
    chooseBackupFolder: () => bridge.chooseBackupFolder(),
    openBackupFolder: () => bridge.openBackupFolder(),
    importFile: () => bridge.importFile(),
    openExternal: (url) => bridge.openExternal(url),
    onBeforeQuit: (cb) => bridge.onBeforeQuit(cb),
  }
}
