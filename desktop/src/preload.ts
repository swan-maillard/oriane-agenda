import { contextBridge, ipcRenderer } from 'electron'
import { channels, type AgendaDesktop } from './contract'

let quitHook: (() => Promise<void>) | null = null
let updateHook: ((version: string) => void) | null = null

// The IPC event never reaches the page: only the request is forwarded to the registered callback.
ipcRenderer.on(channels.beforeQuitRequest, () => {
  const hook = quitHook
  void (hook ? hook().catch(() => undefined) : Promise.resolve()).finally(() =>
    ipcRenderer.send(channels.beforeQuitDone),
  )
})

ipcRenderer.on(channels.updateReady, (_event, version: unknown) => {
  if (typeof version === 'string') updateHook?.(version)
})

const api: AgendaDesktop = {
  readData: () => ipcRenderer.invoke(channels.readData),
  writeData: (json) => ipcRenderer.invoke(channels.writeData, json),
  listBackups: () => ipcRenderer.invoke(channels.listBackups),
  writeBackup: (name, json) => ipcRenderer.invoke(channels.writeBackup, name, json),
  readBackup: (name) => ipcRenderer.invoke(channels.readBackup, name),
  backupFolder: () => ipcRenderer.invoke(channels.backupFolder),
  chooseBackupFolder: () => ipcRenderer.invoke(channels.chooseBackupFolder),
  openBackupFolder: () => ipcRenderer.invoke(channels.openBackupFolder),
  importFile: () => ipcRenderer.invoke(channels.importFile),
  openExternal: (url) => ipcRenderer.invoke(channels.openExternal, url),
  onBeforeQuit: (cb) => {
    quitHook = cb
    ipcRenderer.send(channels.beforeQuitRegister)
  },
  appVersion: () => ipcRenderer.invoke(channels.appVersion),
  onUpdateReady: (cb) => {
    updateHook = cb
    ipcRenderer.send(channels.updateRegister)
  },
  restartToUpdate: () => ipcRenderer.invoke(channels.restartToUpdate),
}

contextBridge.exposeInMainWorld('agendaDesktop', api)
