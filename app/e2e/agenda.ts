import { pbkdf2Sync } from 'node:crypto'
import AxeBuilder from '@axe-core/playwright'
import { expect, type Locator, type Page } from '@playwright/test'
import { DATA_KEY } from '../src/data/storage/keyed'

/** The browser tests run on the `localStorage` storage, seeded with this file and PIN. */
export const PIN = '2468'
const SALT = Buffer.alloc(16, 7)
const ITERATIONS = 210_000
const hash = (secret: string) =>
  pbkdf2Sync(secret, SALT, ITERATIONS, 32, 'sha256').toString('base64')

export const lockRecord = {
  pinHash: hash(PIN),
  recoveryHash: hash('ABCDEFGHJKLMNPQR'),
  salt: SALT.toString('base64'),
  iterations: ITERATIONS,
  failedAttempts: 0,
  blockedUntil: null,
}

export interface AgendaSeed {
  tasks?: unknown[]
  events?: unknown[]
  categories?: unknown[]
  templates?: unknown[]
  settings?: Record<string, unknown>
  /** `null`: first start, no PIN yet. */
  lock?: typeof lockRecord | null
}

export function agendaFile(seed: AgendaSeed = {}) {
  return {
    version: 1,
    savedAt: new Date().toISOString(),
    tasks: [],
    events: [],
    categories: [],
    recurrences: [],
    absences: [],
    resources: [],
    templates: [],
    settings: {},
    lock: lockRecord,
    ...seed,
  }
}

/** Thursday 10 December 2026, 9:00 in Paris: every journey starts here. */
export const NOW = new Date('2026-12-10T08:00:00Z')

/** Writes the file before the app starts, once: a reload keeps what the app saved. */
export async function seedAgenda(page: Page, seed: AgendaSeed = {}) {
  await page.clock.install({ time: NOW })
  await page.addInitScript(
    ([key, json]) => {
      if (localStorage.getItem(key) === null) localStorage.setItem(key, json)
    },
    [DATA_KEY, JSON.stringify(agendaFile(seed))] as const,
  )
}

export async function unlock(page: Page) {
  await page.getByLabel('Code PIN').fill(PIN)
  await page.getByRole('button', { name: 'Déverrouiller' }).click()
  await page.waitForURL((url) => url.pathname !== '/verrou')
}

/** Seeds the file, opens `path` and types the PIN. */
export async function openAgenda(page: Page, path: string, seed: AgendaSeed = {}) {
  await seedAgenda(page, seed)
  await page.goto(path)
  await unlock(page)
}

/** The data file as last written by the app. */
export async function savedFile(page: Page) {
  const json = await page.evaluate((key) => localStorage.getItem(key), DATA_KEY)
  return JSON.parse(json ?? '{}') as {
    tasks: {
      title: string
      status: string
      priority: string
      plannedDate: string | null
      slot: string
      dueDate: string | null
      recurrenceId: string | null
    }[]
    categories: { name: string }[]
  }
}

/** Presses Tab until `target` has the focus: the keyboard-only way to reach a control. */
export async function tabTo(page: Page, target: Locator, max = 40) {
  for (let i = 0; i < max; i++) {
    if (await target.evaluate((el) => el === document.activeElement)) return
    await page.keyboard.press('Tab')
  }
  await expect(target).toBeFocused()
}

/** Opens a date field from the keyboard, moves with the arrows and picks with Enter. */
export async function pickDateByKeys(page: Page, field: Locator, moves: string[]) {
  await field.focus()
  await page.keyboard.press('Enter')
  for (const key of moves) await page.keyboard.press(key)
  await page.keyboard.press('Enter')
}

/** Opens a card's « … » menu from the keyboard and activates `item`. */
export async function menuByKeys(page: Page, title: string, item: string) {
  await page
    .getByRole('button', { name: `Actions : ${title}` })
    .first()
    .focus()
  await page.keyboard.press('Enter')
  const entry = page.getByRole('menuitem', { name: item })
  for (let i = 0; i < 12 && !(await entry.evaluate((el) => el === document.activeElement)); i++)
    await page.keyboard.press('ArrowDown')
  await expect(entry).toBeFocused()
  await page.keyboard.press('Enter')
}

/** Opens a card's sheet by its left edge: its hover buttons cover the right side of the title. */
export async function openCard(page: Page, title: string) {
  await page.getByRole('button', { name: title, exact: true }).click({ position: { x: 6, y: 6 } })
}

/** Axe on the settled screen: colours read mid-transition give false contrast results. */
export async function expectNoSeriousViolation(page: Page) {
  await page.evaluate(() =>
    Promise.all(document.getAnimations().map((a) => a.finished.catch(() => undefined))),
  )
  const { violations } = await new AxeBuilder({ page }).analyze()
  expect(violations.filter((v) => v.impact === 'serious' || v.impact === 'critical')).toEqual([])
}

export function makeTask(over: Record<string, unknown> & { id: string; title: string }) {
  const at = '2026-12-01T08:00:00.000Z'
  return {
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
    createdAt: at,
    completedAt: null,
    deletedAt: null,
    updatedAt: at,
    ...over,
  }
}
