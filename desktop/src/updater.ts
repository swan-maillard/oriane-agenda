/** The only network use of the app: its own updates, from the GitHub Releases of its repo. */
export const UPDATE_HOSTS: readonly string[] = [
  'github.com',
  'objects.githubusercontent.com',
  'release-assets.githubusercontent.com',
]
export const FIRST_CHECK_DELAY_MS = 30_000
export const CHECK_INTERVAL_MS = 6 * 60 * 60 * 1000

/** What is used of electron-updater's `autoUpdater`; a fake in tests. */
export interface UpdaterLike {
  autoDownload: boolean
  autoInstallOnAppQuit: boolean
  logger: unknown
  on(event: 'update-downloaded', listener: (info: { version: string }) => void): unknown
  on(event: 'error', listener: (error: Error) => void): unknown
  checkForUpdates(): Promise<unknown>
  quitAndInstall(isSilent?: boolean, isForceRunAfter?: boolean): void
}

export interface UpdaterOptions {
  updater: UpdaterLike
  /** Tells the window a version is ready (IPC). */
  notifyReady: (version: string) => void
  /** Same path as closing: the page's last write, then main's write queue. */
  flush: () => Promise<void>
  log: (message: string) => void
  setTimeout?: (fn: () => void, ms: number) => unknown
  setInterval?: (fn: () => void, ms: number) => unknown
}

/** `true` for an https request to a GitHub release host; everything else is refused. */
export function isUpdateUrl(raw: string): boolean {
  try {
    const url = new URL(raw)
    return url.protocol === 'https:' && UPDATE_HOSTS.includes(url.hostname)
  } catch {
    return false
  }
}

export function createUpdates(options: UpdaterOptions) {
  const { updater, notifyReady, flush, log } = options
  const later = options.setTimeout ?? ((fn, ms) => setTimeout(fn, ms))
  const every = options.setInterval ?? ((fn, ms) => setInterval(fn, ms))
  let readyVersion: string | null = null

  updater.autoDownload = true
  updater.autoInstallOnAppQuit = true
  updater.logger = {
    info: (m: unknown) => log(String(m)),
    warn: (m: unknown) => log(String(m)),
    error: (m: unknown) => log(String(m)),
    debug: () => undefined,
  }
  updater.on('error', (error) => log(`mise à jour : ${error.message}`))
  updater.on('update-downloaded', (info) => {
    readyVersion = info.version
    notifyReady(info.version)
  })

  function check(): void {
    // Offline or GitHub unreachable: logged, never shown.
    updater.checkForUpdates().catch((error: unknown) => {
      log(`mise à jour : ${error instanceof Error ? error.message : String(error)}`)
    })
  }

  return {
    /** First check after the window is shown, then every 6 h. */
    start(): void {
      later(() => {
        check()
        every(check, CHECK_INTERVAL_MS)
      }, FIRST_CHECK_DELAY_MS)
    },
    /** The version downloaded so far, for a window that registers late. */
    readyVersion: () => readyVersion,
    /** Saves first, then quits and runs the installer, which restarts the app. */
    async restart(): Promise<void> {
      if (readyVersion === null) return
      await flush()
      updater.quitAndInstall(true, true)
    },
  }
}
