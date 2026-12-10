import { BrowserWindow, Menu, screen, shell, type WebContents } from 'electron'
import { readFileSync, writeFileSync } from 'node:fs'
import { APP_ORIGIN, isAppUrl, safeExternalUrl } from './validation'
import { MIN_HEIGHT, MIN_WIDTH, clampZoom, sanitizeState, type WindowState } from './window-state'

// Same value as --color-background in the app's tokens: no white flash before the first paint.
const BACKGROUND = '#fffdf5'

export function openExternalSafely(url: unknown): void {
  const parsed = safeExternalUrl(url)
  if (parsed) void shell.openExternal(parsed.toString())
}

function loadState(file: string): WindowState {
  let saved: unknown
  try {
    saved = JSON.parse(readFileSync(file, 'utf8'))
  } catch {
    saved = null
  }
  return sanitizeState(
    saved,
    screen.getAllDisplays().map((d) => d.workArea),
  )
}

function frenchContextMenu(contents: WebContents) {
  contents.on('context-menu', (_event, params) => {
    const { editFlags } = params
    if (!params.isEditable && !params.selectionText) return
    const items: Electron.MenuItemConstructorOptions[] = params.isEditable
      ? [
          { role: 'cut', label: 'Couper', enabled: editFlags.canCut },
          { role: 'copy', label: 'Copier', enabled: editFlags.canCopy },
          { role: 'paste', label: 'Coller', enabled: editFlags.canPaste },
          { type: 'separator' },
          { role: 'selectAll', label: 'Tout sélectionner', enabled: editFlags.canSelectAll },
        ]
      : [{ role: 'copy', label: 'Copier' }]
    Menu.buildFromTemplate(items).popup()
  })
}

export function createMainWindow(options: {
  preload: string
  /** Without it, a window run by electron.exe (dev, tests) shows the Electron logo. */
  icon: string
  stateFile: string
  packaged: boolean
}): BrowserWindow {
  const state = loadState(options.stateFile)
  const win = new BrowserWindow({
    x: state.x,
    y: state.y,
    width: state.width,
    height: state.height,
    minWidth: MIN_WIDTH,
    minHeight: MIN_HEIGHT,
    show: false,
    backgroundColor: BACKGROUND,
    title: "Agenda d'Oriane",
    icon: options.icon,
    webPreferences: {
      preload: options.preload,
      contextIsolation: true,
      sandbox: true,
      nodeIntegration: false,
      webSecurity: true,
      webviewTag: false,
      spellcheck: false,
      devTools: !options.packaged,
    },
  })
  const contents = win.webContents
  let zoom = state.zoom

  win.once('ready-to-show', () => {
    if (state.maximized) win.maximize()
    win.show()
  })
  contents.on('dom-ready', () => contents.setZoomFactor(zoom))

  let timer: NodeJS.Timeout | undefined
  const save = () => {
    const bounds = win.getNormalBounds()
    const next: WindowState = { ...bounds, maximized: win.isMaximized(), zoom }
    try {
      writeFileSync(options.stateFile, JSON.stringify(next))
    } catch {
      /* window state is a convenience: never block on it */
    }
  }
  const saveSoon = () => {
    clearTimeout(timer)
    timer = setTimeout(save, 500)
  }
  win.on('resize', saveSoon)
  win.on('move', saveSoon)
  win.on('maximize', saveSoon)
  win.on('unmaximize', saveSoon)
  win.on('close', () => {
    clearTimeout(timer)
    save()
  })

  // Navigation lockdown: nothing but the app's own origin, links go to the system browser.
  const block = (event: Electron.Event, url: string) => {
    if (!isAppUrl(url)) {
      event.preventDefault()
      openExternalSafely(url)
    }
  }
  contents.on('will-navigate', (event, url) => block(event, url))
  contents.on('will-frame-navigate', (event) => block(event, event.url))
  contents.setWindowOpenHandler(({ url }) => {
    if (!isAppUrl(url)) openExternalSafely(url)
    return { action: 'deny' }
  })

  // No application menu: keep the standard shortcuts by hand.
  contents.on('before-input-event', (event, input) => {
    if (input.type !== 'keyDown') return
    const ctrl = (input.control || input.meta) && !input.alt
    const setZoom = (value: number) => {
      zoom = clampZoom(value)
      contents.setZoomFactor(zoom)
      saveSoon()
      event.preventDefault()
    }
    if (ctrl && (input.key === '+' || input.key === '=')) setZoom(zoom + 0.1)
    else if (ctrl && input.key === '-') setZoom(zoom - 0.1)
    else if (ctrl && input.key === '0') setZoom(1)
    else if (input.key === 'F11') {
      win.setFullScreen(!win.isFullScreen())
      event.preventDefault()
    } else if (
      options.packaged &&
      (input.key === 'F5' || (ctrl && input.key.toLowerCase() === 'r'))
    ) {
      event.preventDefault()
    } else if (
      !options.packaged &&
      (input.key === 'F12' || (ctrl && input.shift && input.key === 'I'))
    ) {
      contents.toggleDevTools()
      event.preventDefault()
    }
  })

  frenchContextMenu(contents)
  void win.loadURL(`${APP_ORIGIN}/index.html`)
  return win
}
