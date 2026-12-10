import type { RouteLocationNormalizedLoaded, Router, RouterScrollBehavior } from 'vue-router'

export const SEARCH_PATH = '/recherche'
export const SEARCH_DEBOUNCE = 150

export type SearchStep =
  { kind: 'none' } | { kind: 'open'; q: string } | { kind: 'update'; q: string } | { kind: 'leave' }

/** What the address does for the text typed in the top bar's field. */
export function searchStep(text: string, onSearchPage: boolean, currentQ: string): SearchStep {
  const q = text.trim()
  if (!onSearchPage) return q ? { kind: 'open', q } : { kind: 'none' }
  if (q === currentQ) return { kind: 'none' }
  return q ? { kind: 'update', q } : { kind: 'leave' }
}

const isSearch = (route: RouteLocationNormalizedLoaded) => route.path === SEARCH_PATH

/**
 * Drives the address from the search field: the first word opens the results (one history
 * entry), the next keystrokes replace it, clearing goes back to the page left.
 */
export function createLiveSearch(router: Router, history: { state: unknown } = window.history) {
  let origin: string | null = null
  let chain: Promise<unknown> = Promise.resolve()

  async function apply(text: string) {
    const route = router.currentRoute.value
    const step = searchStep(text, isSearch(route), String(route.query.q ?? '').trim())
    if (step.kind === 'open') {
      origin = route.fullPath
      await router.push({ path: SEARCH_PATH, query: { q: step.q } })
    } else if (step.kind === 'update') {
      await router.replace({ path: SEARCH_PATH, query: { q: step.q } })
    } else if (step.kind === 'leave') {
      await leave()
    }
  }

  async function leave() {
    if (!isSearch(router.currentRoute.value)) return
    const back = (history.state as { back?: string | null } | null)?.back
    const to = origin ?? '/'
    origin = null
    if (back !== to) return void (await router.push(to))
    await new Promise<void>((resolve) => {
      const stop = router.afterEach(() => {
        stop()
        resolve()
      })
      router.back()
    })
  }

  return {
    /** Runs after the previous step's navigation, so two quick keystrokes never push twice. */
    run: (text: string) => (chain = chain.then(() => apply(text)).catch(() => undefined)),
    leave: () => (chain = chain.then(leave).catch(() => undefined)),
  }
}

/** A new page starts at the top; Back restores where it was; the same page keeps its place. */
export const scrollBehavior: RouterScrollBehavior = (to, from, saved) => {
  if (saved) return saved
  if (to.path === from.path) return false
  return { top: 0 }
}
