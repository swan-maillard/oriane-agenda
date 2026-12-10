import { _electron as electron, expect, test, type ElectronApplication } from '@playwright/test'
import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

declare global {
  interface Window {
    agendaDesktop: import('../src/contract').AgendaDesktop
  }
}

const desktopDir = fileURLToPath(new URL('..', import.meta.url))
let userData = ''
let app: ElectronApplication | undefined

test.beforeEach(() => {
  userData = mkdtempSync(join(tmpdir(), 'agenda-e2e-'))
})

test.afterEach(async () => {
  await app?.close()
  app = undefined
  rmSync(userData, { recursive: true, force: true })
})

async function launch() {
  app = await electron.launch({
    args: ['.'],
    cwd: desktopDir,
    env: {
      ...process.env,
      AGENDA_USER_DATA: userData,
      AGENDA_BACKUP_DIR: join(userData, 'Sauvegardes'),
    },
  })
  const page = await app.firstWindow()
  await page.waitForLoadState('domcontentloaded')
  return { app, page }
}

test('the window opens on the app origin and exposes the API', async () => {
  const { app, page } = await launch()
  const cspErrors: string[] = []
  page.on('console', (message) => {
    if (/content security policy/i.test(message.text())) cspErrors.push(message.text())
  })
  await page.reload()
  await page.waitForLoadState('networkidle')
  expect(cspErrors).toEqual([])
  expect(app.windows()).toHaveLength(1)
  expect(page.url()).toMatch(/^app:\/\/agenda\//)
  // The window's icon: without it, electron.exe shows its own logo.
  const iconEmpty = await app.evaluate(({ app: main, nativeImage }) =>
    nativeImage.createFromPath(`${main.getAppPath()}/dist-electron/icon.ico`).isEmpty(),
  )
  expect(iconEmpty).toBe(false)
  const keys = await page.evaluate(() => Object.keys(window.agendaDesktop ?? {}).sort())
  expect(keys).toEqual(
    [
      'appVersion',
      'backupFolder',
      'chooseBackupFolder',
      'importFile',
      'listBackups',
      'onBeforeQuit',
      'onUpdateReady',
      'openBackupFolder',
      'openExternal',
      'readBackup',
      'readData',
      'restartToUpdate',
      'writeBackup',
      'writeData',
    ].sort(),
  )
  expect(await page.evaluate(() => 'ipcRenderer' in window || 'require' in window)).toBe(false)
  expect(await page.evaluate(() => window.agendaDesktop.appVersion())).toMatch(/^\d+\.\d+\.\d+$/)
  // Unpackaged: no updater, so restarting does nothing and no pill shows.
  await page.evaluate(() => window.agendaDesktop.restartToUpdate())
  await expect(page.getByText('Nouvelle version prête')).toHaveCount(0)
})

test('data written through the preload lands in agenda.json and reads back', async () => {
  const { page } = await launch()
  expect(await page.evaluate(() => window.agendaDesktop.readData())).toBeNull()
  const json = JSON.stringify({ schemaVersion: 1, note: 'été' })
  await page.evaluate((text) => window.agendaDesktop.writeData(text), json)
  expect(await page.evaluate(() => window.agendaDesktop.readData())).toBe(json)
  expect(readFileSync(join(userData, 'agenda.json'), 'utf8')).toBe(json)
  await expect(page.evaluate(() => window.agendaDesktop.readBackup('../x.json'))).rejects.toThrow()
})

test('foreign navigation, popups and unsafe links are blocked', async () => {
  const { app, page } = await launch()
  await app.evaluate(({ shell }) => {
    const calls: string[] = []
    ;(globalThis as { opened?: string[] }).opened = calls
    shell.openExternal = (url: string) => {
      calls.push(url)
      return Promise.resolve()
    }
  })
  await page.evaluate(() => {
    window.location.href = 'https://example.com/'
  })
  await page.evaluate(() => window.open('https://example.org/'))
  await page.waitForTimeout(500)
  expect(page.url()).toMatch(/^app:\/\/agenda\//)
  expect(app.windows()).toHaveLength(1)
  await expect(
    page.evaluate(() => window.agendaDesktop.openExternal('file:///C:/Windows')),
  ).rejects.toThrow()
  await page.evaluate(() => window.agendaDesktop.openExternal('https://example.net/'))
  const opened = await app.evaluate(() => (globalThis as { opened?: string[] }).opened)
  expect(opened).toEqual(['https://example.com/', 'https://example.org/', 'https://example.net/'])
})

test('the protocol sends the CSP and refuses path traversal', async () => {
  const { page } = await launch()
  const csp = await page.evaluate(async () => {
    const response = await fetch('app://agenda/index.html')
    return response.headers.get('content-security-policy')
  })
  expect(csp).toContain("default-src 'none'")
  const status = await page.evaluate(
    async () => (await fetch('app://agenda/%2e%2e%2fmain.cjs')).status,
  )
  expect([403, 404]).toContain(status)
})
