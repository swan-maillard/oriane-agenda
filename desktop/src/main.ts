import {
  app,
  BrowserWindow,
  dialog,
  ipcMain,
  Menu,
  nativeTheme,
  net,
  protocol,
  session,
  shell,
  type IpcMainEvent,
  type IpcMainInvokeEvent,
} from 'electron'
import { mkdir, stat, readFile } from 'node:fs/promises'
import { extname, join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { autoUpdater } from 'electron-updater'
import { channels } from './contract'
import { createStorage } from './storage'
import {
  CSP,
  MAX_BYTES,
  assertBackupName,
  assertJsonText,
  isAppUrl,
  resolveInside,
  safeExternalUrl,
} from './validation'
import { createUpdates, isUpdateUrl } from './updater'
import { createMainWindow } from './window'

const PRODUCT = "Agenda d'Oriane"
const FLUSH_TIMEOUT_MS = 5000
const MIME: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
}

protocol.registerSchemesAsPrivileged([
  { scheme: 'app', privileges: { standard: true, secure: true, supportFetchAPI: true } },
])

app.setName(PRODUCT)
app.setAppUserModelId('fr.oriane.agenda')
// The override exists for tests only: a packaged build always uses %APPDATA%\Agenda d'Oriane.
const testing = !app.isPackaged
const userData =
  testing && process.env.AGENDA_USER_DATA
    ? process.env.AGENDA_USER_DATA
    : join(app.getPath('appData'), PRODUCT)
app.setPath('userData', userData)
nativeTheme.themeSource = 'light'
Menu.setApplicationMenu(null)

const storage = createStorage({
  dataDir: userData,
  defaultBackupDir:
    testing && process.env.AGENDA_BACKUP_DIR
      ? process.env.AGENDA_BACKUP_DIR
      : join(app.getPath('documents'), PRODUCT, 'Sauvegardes'),
})
const rendererRoot = join(__dirname, 'renderer')
let mainWindow: BrowserWindow | null = null
let quitHookRegistered = false
let updates: ReturnType<typeof createUpdates> | null = null

function assertSender(event: IpcMainInvokeEvent | IpcMainEvent): void {
  if (
    !mainWindow ||
    event.sender !== mainWindow.webContents ||
    !isAppUrl(event.senderFrame?.url ?? '')
  ) {
    throw new Error('Appelant non autorisé')
  }
}

function handle<Args extends unknown[], R>(
  channel: string,
  fn: (...args: Args) => Promise<R> | R,
): void {
  ipcMain.handle(channel, (event, ...args) => {
    assertSender(event)
    return fn(...(args as Args))
  })
}

function registerIpc(): void {
  handle(channels.readData, () => storage.readData())
  handle(channels.writeData, (json: unknown) => storage.writeData(assertJsonText(json)))
  handle(channels.listBackups, () => storage.listBackups())
  handle(channels.writeBackup, (name: unknown, json: unknown) =>
    storage.writeBackup(assertBackupName(name), assertJsonText(json)),
  )
  handle(channels.readBackup, (name: unknown) => storage.readBackup(assertBackupName(name)))
  handle(channels.backupFolder, () => storage.backupFolder())
  handle(channels.chooseBackupFolder, async () => {
    const options = {
      title: 'Choisir le dossier des sauvegardes',
      buttonLabel: 'Choisir ce dossier',
      defaultPath: await storage.backupFolder(),
      properties: ['openDirectory', 'createDirectory'] as Array<
        'openDirectory' | 'createDirectory'
      >,
    }
    const result = mainWindow
      ? await dialog.showOpenDialog(mainWindow, options)
      : await dialog.showOpenDialog(options)
    const folder = result.filePaths[0]
    if (result.canceled || !folder) return null
    await storage.setBackupFolder(folder)
    return folder
  })
  handle(channels.openBackupFolder, async () => {
    const folder = await storage.backupFolder()
    await mkdir(folder, { recursive: true })
    const error = await shell.openPath(folder)
    if (error) throw new Error(error)
  })
  handle(channels.importFile, async () => {
    const options = {
      title: 'Importer une sauvegarde',
      buttonLabel: 'Importer',
      filters: [{ name: 'Sauvegarde (*.json)', extensions: ['json'] }],
      properties: ['openFile'] as Array<'openFile'>,
    }
    const result = mainWindow
      ? await dialog.showOpenDialog(mainWindow, options)
      : await dialog.showOpenDialog(options)
    const file = result.filePaths[0]
    if (result.canceled || !file) return null
    if ((await stat(file)).size > MAX_BYTES) throw new Error('Fichier trop volumineux')
    return readFile(file, 'utf8')
  })
  handle(channels.openExternal, async (url: unknown) => {
    const parsed = safeExternalUrl(url)
    if (!parsed) throw new Error('Adresse non autorisée')
    await shell.openExternal(parsed.toString())
  })
  ipcMain.on(channels.beforeQuitRegister, (event) => {
    assertSender(event)
    quitHookRegistered = true
  })
  handle(channels.appVersion, () => app.getVersion())
  ipcMain.on(channels.updateRegister, (event) => {
    assertSender(event)
    const version = updates?.readyVersion()
    if (version) event.sender.send(channels.updateReady, version)
  })
  handle(channels.restartToUpdate, () => updates?.restart())
}

function serveApp(): void {
  protocol.handle('app', async (request) => {
    const url = new URL(request.url)
    if (url.host !== 'agenda' || !['GET', 'HEAD'].includes(request.method)) {
      return new Response('Introuvable', { status: 404 })
    }
    let file = resolveInside(rendererRoot, url.pathname === '/' ? '/index.html' : url.pathname)
    if (!file) return new Response('Interdit', { status: 403 })
    // A path without extension is a route of the single-page app.
    if (!extname(file)) file = join(rendererRoot, 'index.html')
    try {
      if (!(await stat(file)).isFile()) throw new Error('not a file')
    } catch {
      return new Response('Introuvable', { status: 404 })
    }
    const upstream = await net.fetch(pathToFileURL(file).toString())
    return new Response(upstream.body, {
      status: upstream.status,
      headers: {
        'Content-Type': MIME[extname(file).toLowerCase()] ?? 'application/octet-stream',
        'Content-Security-Policy': CSP,
        'X-Content-Type-Options': 'nosniff',
      },
    })
  })
}

function lockDownSession(): void {
  const ses = session.defaultSession
  ses.setPermissionRequestHandler((_contents, _permission, callback) => callback(false))
  ses.setPermissionCheckHandler(() => false)
  ses.setDevicePermissionHandler(() => false)
  ses.setSpellCheckerEnabled(false)
  // Nothing in the app needs the network: refuse it, whatever the page tries.
  ses.webRequest.onBeforeRequest(
    { urls: ['http://*/*', 'https://*/*', 'ws://*/*', 'wss://*/*', 'ftp://*/*'] },
    (_details, callback) => callback({ cancel: true }),
  )
  // electron-updater's own session: GitHub release hosts only.
  session
    .fromPartition('electron-updater', { cache: false })
    .webRequest.onBeforeRequest((details, callback) =>
      callback({ cancel: !isUpdateUrl(details.url) }),
    )
}

/** Packaged builds only: never in development nor in the tests. */
function startUpdates(win: BrowserWindow): void {
  if (!app.isPackaged) return
  updates = createUpdates({
    updater: autoUpdater,
    notifyReady: (version) => {
      if (mainWindow && !mainWindow.webContents.isDestroyed()) {
        mainWindow.webContents.send(channels.updateReady, version)
      }
    },
    // Closing flushes again; by then nothing is pending, so it is immediate.
    flush: async () => {
      if (mainWindow) await flushBeforeClose(mainWindow)
    },
    log: (message) => console.log(message),
  })
  win.once('show', () => updates?.start())
}

/** Waits for the renderer's last write (max 5 s), then for main's own write queue. */
async function flushBeforeClose(win: BrowserWindow): Promise<void> {
  const timeout = new Promise<void>((done) => setTimeout(done, FLUSH_TIMEOUT_MS))
  if (quitHookRegistered && !win.webContents.isDestroyed()) {
    const done = new Promise<void>((resolve) =>
      ipcMain.once(channels.beforeQuitDone, () => resolve()),
    )
    win.webContents.send(channels.beforeQuitRequest)
    await Promise.race([done, timeout])
  }
  await Promise.race([storage.flush().catch(() => undefined), timeout])
}

function openWindow(): void {
  const win = createMainWindow({
    preload: join(__dirname, 'preload.cjs'),
    icon: join(__dirname, 'icon.ico'),
    stateFile: join(userData, 'window-state.json'),
    packaged: app.isPackaged,
  })
  mainWindow = win
  startUpdates(win)
  let closing = false
  win.on('close', (event) => {
    if (closing) return
    event.preventDefault()
    closing = true
    win.hide()
    void flushBeforeClose(win).finally(() => win.destroy())
  })
  win.on('closed', () => {
    mainWindow = null
  })
}

if (!app.requestSingleInstanceLock()) {
  app.quit()
} else {
  app.on('second-instance', () => {
    if (!mainWindow) return
    if (mainWindow.isMinimized()) mainWindow.restore()
    mainWindow.show()
    mainWindow.focus()
  })
  app.on('web-contents-created', (_event, contents) => {
    contents.on('will-attach-webview', (event) => event.preventDefault())
  })
  app.on('window-all-closed', () => app.quit())
  void app.whenReady().then(() => {
    serveApp()
    lockDownSession()
    registerIpc()
    openWindow()
  })
}
