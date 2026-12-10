import {
  _electron as electron,
  expect,
  test,
  type ElectronApplication,
  type Page,
} from '@playwright/test'
import { execSync } from 'node:child_process'
import { pbkdf2Sync } from 'node:crypto'
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const desktopDir = fileURLToPath(new URL('..', import.meta.url))
const PIN = '2468'
const SALT = Buffer.alloc(16, 7)
const hash = (secret: string) => pbkdf2Sync(secret, SALT, 210_000, 32, 'sha256').toString('base64')
const lock = {
  pinHash: hash(PIN),
  recoveryHash: hash('ABCDEFGHJKLMNPQR'),
  salt: SALT.toString('base64'),
  iterations: 210_000,
  failedAttempts: 0,
  blockedUntil: null,
}

const task = (id: string, title: string) => ({
  id,
  title,
  status: 'todo',
  priority: 'moderate',
  categoryId: null,
  plannedDate: null,
  slot: 'none',
  dueDate: null,
  description: '',
  subtasks: [],
  recurrenceId: null,
  occurrenceDate: null,
  slotRank: 0,
  priorityRank: null,
  createdAt: '2026-12-01T08:00:00.000Z',
  completedAt: null,
  deletedAt: null,
  updatedAt: '2026-12-01T08:00:00.000Z',
})
const uuid = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`

function agendaJson(titles: string[]) {
  return JSON.stringify({
    version: 1,
    savedAt: new Date().toISOString(),
    tasks: titles.map((t, i) => task(uuid(i + 1), t)),
    events: [],
    categories: [],
    recurrences: [],
    absences: [],
    resources: [],
    templates: [],
    settings: {},
    lock,
  })
}

const parisToday = () =>
  new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Paris' }).format(new Date())
/** Task titles of a file; empty while it is not yet whole JSON (for polling). */
const titlesOf = (path: string) => {
  try {
    const file = JSON.parse(readFileSync(path, 'utf8')) as { tasks: { title: string }[] }
    return file.tasks.map((t) => t.title).sort()
  } catch {
    return []
  }
}

let root = ''
let userData = ''
let backupDir = ''
let app: ElectronApplication | undefined

test.beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), 'agenda-e2e-backup-'))
  userData = join(root, 'data')
  backupDir = join(root, 'Sauvegardes')
  mkdirSync(userData)
})

test.afterEach(async () => {
  await app?.close().catch(() => undefined)
  app = undefined
  rmSync(root, { recursive: true, force: true })
})

async function launch(): Promise<Page> {
  app = await electron.launch({
    args: ['.'],
    cwd: desktopDir,
    env: { ...process.env, AGENDA_USER_DATA: userData, AGENDA_BACKUP_DIR: backupDir },
  })
  const page = await app.firstWindow()
  await page.waitForLoadState('domcontentloaded')
  return page
}

async function launchWhenFree(): Promise<Page> {
  for (let attempt = 1; ; attempt++) {
    try {
      return await launch()
    } catch (error) {
      if (attempt >= 8) throw error
      await new Promise((done) => setTimeout(done, 1000))
    }
  }
}

async function stop(): Promise<void> {
  await app?.close()
  app = undefined
}

async function unlock(page: Page) {
  await page.getByLabel('Code PIN').fill(PIN)
  await page.getByRole('button', { name: 'Déverrouiller' }).click()
  await page.waitForURL((url) => url.pathname !== '/verrou')
}

async function addTask(page: Page, title: string) {
  await page.getByRole('button', { name: 'Nouvelle tâche' }).click()
  const dialog = page.getByRole('dialog', { name: 'Nouvelle tâche' })
  await dialog.getByLabel('Nom de la tâche').fill(title)
  await dialog.getByRole('button', { name: 'Créer la tâche' }).click()
  await expect(dialog).toBeHidden()
}

async function openBackupSettings(page: Page) {
  await page.getByRole('link', { name: 'Paramètres' }).click()
  // Wide window: a section link; narrow: a folded section.
  const section = { name: 'Sécurité et données' }
  await page.getByRole('link', section).or(page.getByRole('button', section)).click()
}

const copies = () => (existsSync(backupDir) ? readdirSync(backupDir).sort() : [])
const dataFile = () => join(userData, 'agenda.json')

test('daily copy: one a day, a manual copy with the time, 14 kept', async () => {
  mkdirSync(backupDir)
  for (let day = 1; day <= 16; day++) {
    const name = `agenda-2026-11-${String(day).padStart(2, '0')}.json`
    writeFileSync(join(backupDir, name), agendaJson([`ancienne ${day}`]))
  }
  writeFileSync(dataFile(), agendaJson(['Une tâche']))
  const daily = `agenda-${parisToday()}.json`

  let page = await launch()
  await unlock(page)
  await expect.poll(copies).toContain(daily)
  // 16 old copies + today's: only the newest 14 remain.
  expect(copies().filter((n) => /^agenda-.+\.json$/.test(n))).toHaveLength(14)
  expect(copies()).not.toContain('agenda-2026-11-01.json')
  expect(titlesOf(join(backupDir, daily))).toEqual(['Une tâche'])
  await stop()

  const before = copies()
  page = await launch()
  await unlock(page)
  await page.waitForTimeout(1500)
  expect(copies()).toEqual(before)

  await openBackupSettings(page)
  await page.getByRole('button', { name: 'Sauvegarder maintenant' }).click()
  const manual = new RegExp(`^agenda-${parisToday()}-\\d{4}\\.json$`)
  await expect.poll(() => copies().filter((n) => manual.test(n))).toHaveLength(1)
})

test('restore: identical data, a safety copy first, the app shows the restored tasks', async () => {
  writeFileSync(dataFile(), agendaJson(['Tâche A', 'Tâche B']))
  const page = await launch()
  await unlock(page)
  const daily = join(backupDir, `agenda-${parisToday()}.json`)
  await expect.poll(() => existsSync(daily)).toBe(true)
  const copyTitles = titlesOf(daily)
  expect(copyTitles).toEqual(['Tâche A', 'Tâche B'])

  await addTask(page, 'Tâche C')
  await expect.poll(() => titlesOf(dataFile())).toEqual(['Tâche A', 'Tâche B', 'Tâche C'])

  await openBackupSettings(page)
  await page
    .getByRole('button', { name: /^Restaurer la copie/ })
    .first()
    .click()
  await page.getByRole('dialog').getByRole('button', { name: 'Restaurer', exact: true }).click()

  await expect.poll(() => titlesOf(dataFile())).toEqual(copyTitles)
  const safety = copies().find((n) => n.endsWith('-avant-restauration.json'))
  expect(safety).toBeDefined()
  expect(titlesOf(join(backupDir, safety!))).toEqual(['Tâche A', 'Tâche B', 'Tâche C'])

  await page.getByRole('link', { name: 'Priorités' }).click()
  await expect(page.getByText('Tâche A').first()).toBeVisible()
  await expect(page.getByText('Tâche C')).toHaveCount(0)
})

test('restoring a copy that names another folder does not move the backups', async () => {
  writeFileSync(dataFile(), agendaJson(['Tâche A']))
  const page = await launch()
  await unlock(page)
  const daily = `agenda-${parisToday()}.json`
  await expect.poll(copies).toContain(daily)
  const elsewhere = join(root, 'ailleurs')
  const stray = JSON.parse(readFileSync(join(backupDir, daily), 'utf8')) as {
    settings: Record<string, unknown>
  }
  stray.settings = { backup: { folder: elsewhere, keep: 3 } }
  writeFileSync(join(backupDir, 'agenda-2026-12-01.json'), JSON.stringify(stray))

  await openBackupSettings(page)
  await expect(page.getByText('Dossier de sauvegarde :')).toContainText(backupDir)
  await page
    .getByRole('button', { name: /^Restaurer la copie/ })
    .first()
    .click()
  await page.getByRole('dialog').getByRole('button', { name: 'Restaurer', exact: true }).click()
  await expect.poll(() => copies().some((n) => n.endsWith('-avant-restauration.json'))).toBe(true)
  await expect(page.getByText('Copie restaurée')).toBeVisible()
  expect(existsSync(elsewhere)).toBe(false)
  await expect(page.getByText('Dossier de sauvegarde :')).toContainText(backupDir)
})

test('kill mid-write: agenda.json is the old or a whole new state', async () => {
  writeFileSync(dataFile(), agendaJson(['ancien']))
  let page = await launch()
  await page.evaluate(
    (payload) => {
      const pad = 'x'.repeat(3_000_000)
      const make = (i: number) =>
        payload.replace('"ancien"', `"v${i}"`).replace('"settings"', `"pad":"${pad}","settings"`)
      void (async () => {
        for (let i = 0; i < 200; i++) await window.agendaDesktop.writeData(make(i))
      })()
    },
    agendaJson(['ancien']),
  )
  await page.waitForTimeout(400)
  const exited = new Promise((done) => app!.process().once('exit', done))
  // The whole process tree, like a power cut: child processes would keep the profile locked.
  if (process.platform === 'win32') execSync(`taskkill /pid ${app!.process().pid} /T /F`)
  else app!.process().kill('SIGKILL')
  await exited
  app = undefined

  const parsed = JSON.parse(readFileSync(dataFile(), 'utf8')) as { tasks: { title: string }[] }
  expect(parsed.tasks[0]?.title).toMatch(/^(ancien|v\d+)$/)

  // The killed app's child processes may still hold the profile for a moment.
  page = await launchWhenFree()
  await unlock(page)
  await page.evaluate(() => window.agendaDesktop.writeData(JSON.stringify({ version: 1 })))
  expect(JSON.parse(readFileSync(dataFile(), 'utf8'))).toEqual({ version: 1 })
  expect(readdirSync(userData).filter((n) => n.endsWith('.tmp'))).toEqual([])
})

test('corrupted file: the latest copy is offered and restores', async () => {
  mkdirSync(backupDir)
  writeFileSync(join(backupDir, 'agenda-2026-12-01.json'), agendaJson(['vieille']))
  writeFileSync(join(backupDir, 'agenda-2026-12-05.json'), agendaJson(['récente']))
  writeFileSync(dataFile(), '{"version":1,"tasks":[{"tit')
  const page = await launch()
  await expect(page.getByRole('heading', { name: 'Fichier illisible' })).toBeVisible()
  const items = page.getByRole('list', { name: 'Copies de sauvegarde' }).getByRole('listitem')
  await items.first().getByRole('button', { name: 'Restaurer' }).click()
  await expect.poll(() => titlesOf(dataFile())).toEqual(['récente'])
  await expect.poll(() => copies().some((n) => n.startsWith('agenda-illisible-'))).toBe(true)
  await unlock(page)
  await page.getByRole('link', { name: 'Priorités' }).click()
  await expect(page.getByText('récente').first()).toBeVisible()
})

test('corrupted file: starting empty keeps the bad file aside', async () => {
  const garbage = '{"version":1,"tasks":[{"tit'
  writeFileSync(dataFile(), garbage)
  const page = await launch()
  await page.getByRole('button', { name: "Repartir d'un agenda vide" }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Repartir de zéro' }).click()
  await expect.poll(() => copies().some((n) => n.startsWith('agenda-illisible-'))).toBe(true)
  const aside = copies().find((n) => n.startsWith('agenda-illisible-'))!
  expect(readFileSync(join(backupDir, aside), 'utf8')).toBe(garbage)
  await expect.poll(() => readFileSync(dataFile(), 'utf8')).toContain('"tasks":[]')
})

test('quit flush: a change made just before closing is in agenda.json', async () => {
  writeFileSync(dataFile(), agendaJson(['Tâche A']))
  const page = await launch()
  await unlock(page)
  await addTask(page, 'Tâche de dernière minute')
  const exited = new Promise((done) => app!.process().once('exit', done))
  await app!.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0]?.close())
  await exited
  app = undefined
  expect(titlesOf(dataFile())).toEqual(['Tâche A', 'Tâche de dernière minute'])
})
