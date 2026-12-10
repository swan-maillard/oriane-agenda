import { appendFileSync, writeFileSync } from 'node:fs'
import { expect, test, type CDPSession, type Page } from '@playwright/test'
import { DATA_KEY } from '../src/data/storage/keyed'
import { lockRecord, PIN } from '../e2e/agenda'
import { heavyAgenda } from './heavyAgenda'

// Not a journey: timings on ~1 year of data, median of RUNS. `npm run perf -w app`.
const RUNS = Number(process.env.PERF_RUNS ?? 5)
const file = JSON.stringify({ ...heavyAgenda(), lock: lockRecord })
const results: Record<string, number[]> = {}
const record = (name: string, ms: number) => (results[name] ??= []).push(Math.round(ms))
// PERF_PROFILE=dir: CPU profile of each timed action on the first run, top functions in summary.txt.
const PROFILE = process.env.PERF_PROFILE
let cdp: CDPSession | undefined
const profiled = new Set<string>()

interface ProfileNode {
  id: number
  callFrame: { functionName: string; url: string; lineNumber: number }
  hitCount?: number
  children?: number[]
}

/** Self and total milliseconds per function, the 15 heaviest of each. */
function summarize(
  name: string,
  profile: { nodes: ProfileNode[]; startTime: number; endTime: number; samples: number[] },
) {
  const per = (profile.endTime - profile.startTime) / 1000 / Math.max(1, profile.samples.length)
  const byId = new Map(profile.nodes.map((n) => [n.id, n]))
  const key = (n: ProfileNode) =>
    `${n.callFrame.functionName || '(anonyme)'} ${n.callFrame.url.split('/').pop()}:${n.callFrame.lineNumber + 1}`
  const self = new Map<string, number>()
  const total = new Map<string, number>()
  const walk = (id: number, open: Set<string>): number => {
    const n = byId.get(id)!
    const k = key(n)
    const own = (n.hitCount ?? 0) * per
    self.set(k, (self.get(k) ?? 0) + own)
    const inner = new Set(open).add(k)
    let sum = own
    for (const c of n.children ?? []) sum += walk(c, inner)
    if (!open.has(k)) total.set(k, (total.get(k) ?? 0) + sum)
    return sum
  }
  walk(profile.nodes[0]!.id, new Set())
  const top = (m: Map<string, number>) =>
    [...m]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 15)
      .map(([k, v]) => `  ${v.toFixed(1).padStart(7)} ${k}`)
  return [`## ${name}`, 'self:', ...top(self), 'total:', ...top(total), ''].join('\n')
}

/** Runs `action` in the page and waits until `done` holds, then for the next frame painted. */
async function timed(page: Page, action: string, done: string, name = ''): Promise<number> {
  const profiling = PROFILE && cdp && name && !profiled.has(name)
  if (profiling) {
    profiled.add(name)
    await cdp!.send('Profiler.setSamplingInterval', { interval: 100 })
    await cdp!.send('Profiler.start')
  }
  const ms = await page.evaluate(
    async ([a, d]) => {
      const act = new Function(a) as () => void
      const ok = new Function(`return (${d})`) as () => boolean
      const t0 = performance.now()
      act()
      while (!ok()) {
        if (performance.now() - t0 > 10_000) throw new Error(`Jamais vrai : ${d}`)
        await new Promise((r) => setTimeout(r, 0))
      }
      await new Promise((r) => requestAnimationFrame(() => setTimeout(r, 0)))
      return performance.now() - t0
    },
    [action, done] as const,
  )
  if (profiling) {
    const { profile } = await cdp!.send('Profiler.stop')
    const slug = name.replace(/[^a-z0-9]+/gi, '-')
    writeFileSync(`${PROFILE}/${slug}.cpuprofile`, JSON.stringify(profile))
    appendFileSync(
      `${PROFILE}/summary.txt`,
      `${summarize(`${name} (${Math.round(ms)} ms)`, profile as never)}\n`,
    )
  }
  return ms
}

const q = (sel: string) => `document.querySelector(${JSON.stringify(sel)})`
const h1Is = (text: string) => `${q('h1')}?.textContent.trim() === ${JSON.stringify(text)}`
const navClick = (label: string) =>
  `[...document.querySelectorAll('.app-sidebar__label')].find((a) => a.textContent.trim() === ${JSON.stringify(label)}).click()`
const buttonClick = (label: string) =>
  `[...document.querySelectorAll('button')].find((b) => b.getAttribute('aria-label') === ${JSON.stringify(label)} || b.textContent.trim() === ${JSON.stringify(label)}).click()`

async function install(page: Page) {
  await page.addInitScript(
    ([key, json]) => {
      if (localStorage.getItem(key) === null) localStorage.setItem(key, json)
      const w = window as unknown as { __writes: number[] }
      w.__writes = []
      const set = Storage.prototype.setItem
      const stringify = JSON.stringify
      let last = 0
      JSON.stringify = function (...args: Parameters<typeof stringify>) {
        const t = performance.now()
        const out = stringify(...args)
        if (out && out.length > 100_000) last = performance.now() - t
        return out
      } as typeof stringify
      Storage.prototype.setItem = function (k: string, v: string) {
        const t = performance.now()
        set.call(this, k, v)
        if (k === key && v.length > 100_000) w.__writes.push(last + performance.now() - t)
      }
    },
    [DATA_KEY, file] as const,
  )
}

async function open(page: Page) {
  await page.goto('/')
  await expect(page.getByRole('heading', { level: 1, name: 'Agenda verrouillé' })).toBeVisible()
  record('Chargement à froid → écran du PIN', await page.evaluate(() => performance.now()))
  await page.getByLabel('Code PIN').fill(PIN)
  const pbkdf2 = await page.evaluate(async (pin) => {
    const t = performance.now()
    const key = await crypto.subtle.importKey(
      'raw',
      new TextEncoder().encode(pin),
      'PBKDF2',
      false,
      ['deriveBits'],
    )
    await crypto.subtle.deriveBits(
      { name: 'PBKDF2', hash: 'SHA-256', salt: new Uint8Array(16), iterations: 210_000 },
      key,
      256,
    )
    return performance.now() - t
  }, PIN)
  record('  dont PBKDF2 seul (210 000 itérations)', pbkdf2)
  record(
    'Déverrouillage → Planning affiché',
    await timed(
      page,
      `document.querySelector('form').requestSubmit()`,
      `${h1Is('Planning')} && document.querySelectorAll('[data-drag-id]').length > 0`,
    ),
  )
}

test('mesures sur un an de données', async ({ page }) => {
  test.setTimeout(600_000)
  await page.setViewportSize({ width: 1440, height: 900 })
  await install(page)
  if (PROFILE) {
    cdp = await page.context().newCDPSession(page)
    await cdp.send('Profiler.enable')
    writeFileSync(`${PROFILE}/summary.txt`, '')
  }
  for (let run = 0; run < RUNS; run++) {
    await open(page)

    for (const [label, title] of [
      ['Priorités', 'Priorités'],
      ['Suivis', 'Suivis'],
      ['Tâches terminées', 'Tâches terminées'],
      ['Bilan', 'Bilan'],
      ['Paramètres', 'Paramètres'],
      ['Planning', 'Planning'],
    ] as const) {
      record(`Page ${title}`, await timed(page, navClick(label), h1Is(title), `Page ${title}`))
    }
    const viewIs = (v: string) =>
      `[...document.querySelectorAll('[role=radio],button')].some((b) => b.textContent.trim() === ${JSON.stringify(v)} && (b.getAttribute('aria-checked') === 'true' || b.getAttribute('aria-pressed') === 'true'))`
    const viewClick = (v: string) =>
      `[...document.querySelectorAll('[role=radio],button')].find((b) => b.textContent.trim() === ${JSON.stringify(v)}).click()`
    for (const v of ['Jour', 'Verticale', 'Mois', 'Semaine']) {
      record(`Vue ${v}`, await timed(page, viewClick(v), viewIs(v), `Vue ${v}`))
    }
    const period = `${q('.planning-toolbar p[aria-live]')}?.textContent`
    for (let i = 0; i < 3; i++) {
      const before = await page.evaluate(`${period}`)
      record(
        'Semaine suivante',
        await timed(
          page,
          buttonClick('Semaine suivante'),
          `${period} !== ${JSON.stringify(before)}`,
        ),
      )
    }
    await page.getByRole('button', { name: 'Aujourd’hui' }).click()

    record(
      'Ouvrir la fiche',
      await timed(
        page,
        `document.querySelector('[data-drag-id] .task-card__title').click()`,
        `!!document.querySelector('[role=dialog]')`,
      ),
    )
    record(
      'Fermer la fiche',
      await timed(
        page,
        `document.activeElement.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))`,
        `!document.querySelector('[role=dialog]')`,
      ),
    )
    const check = `[...document.querySelectorAll('input[type=checkbox]')].find((b) => /^(Terminer|Rouvrir) : /.test(b.getAttribute('aria-label') ?? '') && b.closest('[data-drag-id]'))`
    const checkLabel = await page.evaluate(`${check}.getAttribute('aria-label')`)
    const id = await page.evaluate(`${check}.closest('[data-drag-id]').dataset.dragId`)
    record(
      'Cocher une tâche',
      await timed(
        page,
        `${check}.click()`,
        `document.querySelector('[data-drag-id="${id}"] input[type=checkbox]')?.getAttribute('aria-label') !== ${JSON.stringify(checkLabel)}`,
      ),
    )
    await page.waitForTimeout(500)
    const writes = await page.evaluate(() => (window as unknown as { __writes: number[] }).__writes)
    if (writes.length) record('Écriture (sérialiser + enregistrer)', writes[writes.length - 1]!)

    // Drag the first card to the next day's morning, measured as the longest event handled.
    await page.evaluate(() => {
      const w = window as unknown as { __events: number[] }
      w.__events = []
      new PerformanceObserver((list) => {
        for (const e of list.getEntries()) w.__events.push(e.duration)
      }).observe({
        type: 'event',
        durationThreshold: 16,
        buffered: false,
      } as PerformanceObserverInit)
    })
    const card = page.locator('[data-drag-id]').first()
    const zones = page.locator('[data-drop-zone]')
    const target = zones.nth(3)
    const a = (await card.boundingBox())!
    const b = (await target.boundingBox())!

    await page.mouse.move(a.x + 8, a.y + 8)
    await page.mouse.down()
    await page.mouse.move(a.x + 30, a.y + 30, { steps: 3 })
    await page.mouse.move(b.x + 20, b.y + 10, { steps: 10 })
    await page.mouse.up()

    await page.waitForTimeout(300)
    const ev = await page.evaluate(() => (window as unknown as { __events: number[] }).__events)
    record('Glisser-déposer (pire évènement)', Math.max(0, ...ev))

    await page.goto('about:blank')
    await page.goto('/')
    await expect(page.getByRole('heading', { level: 1, name: 'Agenda verrouillé' })).toBeVisible()
    await page.getByLabel('Code PIN').fill(PIN)
    await page.keyboard.press('Enter')
    await expect(page.getByRole('heading', { level: 1, name: 'Planning' })).toBeVisible()
    await page.getByRole('searchbox', { name: 'Rechercher' }).focus()
    record(
      'Recherche : taper « dossier »',
      await timed(
        page,
        `const f = document.activeElement; f.value = 'dossier'; f.dispatchEvent(new Event('input', { bubbles: true }))`,
        `document.body.textContent.includes('pour « dossier »')`,
        'Recherche dossier',
      ),
    )
    record(
      'Recherche : un mot de plus',
      await timed(
        page,
        `const f = document.activeElement; f.value = 'dossier jury'; f.dispatchEvent(new Event('input', { bubbles: true }))`,
        `document.body.textContent.includes('pour « dossier jury »')`,
        'Recherche dossier jury',
      ),
    )
    await page.evaluate((key) => localStorage.removeItem(key), DATA_KEY)
  }

  const median = (xs: number[]) => [...xs].sort((x, y) => x - y)[Math.floor(xs.length / 2)]!
  const rows = Object.entries(results).map(([k, v]) => `| ${k} | ${median(v)} | ${v.join(', ')} |`)
  const table = ['| Mesure | Médiane (ms) | Essais |', '|---|---|---|', ...rows].join('\n')
  console.log(`\n${table}\n`)
  if (process.env.PERF_OUT) writeFileSync(process.env.PERF_OUT, table)
})
