import { describe, expect, it } from 'vitest'
import { createMemoryHistory, createRouter } from 'vue-router'
import { createLiveSearch, scrollBehavior, searchStep } from '../liveSearch'

const page = { template: '<div />' }

function setup() {
  const history = createMemoryHistory()
  const router = createRouter({
    history,
    routes: [
      { path: '/', component: page },
      { path: '/priorites', component: page },
      { path: '/recherche', component: page },
    ],
  })
  // The memory history keeps no `back` in its state: the test stands in for the browser's.
  const state = { back: null as string | null }
  router.afterEach((to, from) => {
    const opened = to.path === '/recherche' && from.path !== '/recherche' && from.matched.length > 0
    state.back = opened ? from.fullPath : state.back
  })
  return {
    router,
    state,
    live: createLiveSearch(router, {
      get state() {
        return state
      },
    }),
  }
}

describe('searchStep', () => {
  it('ouvre les résultats depuis une autre page, rien pour un champ vide', () => {
    expect(searchStep(' rectorat ', false, '')).toEqual({ kind: 'open', q: 'rectorat' })
    expect(searchStep('  ', false, '')).toEqual({ kind: 'none' })
  })

  it('remplace la recherche en cours, repart quand le champ est vidé', () => {
    expect(searchStep('rect', true, 're')).toEqual({ kind: 'update', q: 'rect' })
    expect(searchStep('rect ', true, 'rect')).toEqual({ kind: 'none' })
    expect(searchStep('', true, 'rect')).toEqual({ kind: 'leave' })
  })
})

describe('createLiveSearch', () => {
  it('une seule entrée d’historique pendant la frappe, puis retour à la page quittée', async () => {
    const { router, live } = setup()
    await router.push('/priorites')
    await live.run('r')
    await live.run('re')
    await live.run('rec')
    expect(router.currentRoute.value.fullPath).toBe('/recherche?q=rec')
    await live.run('')
    expect(router.currentRoute.value.fullPath).toBe('/priorites')
    // Back from the page left goes before the search, not through each keystroke.
    expect(router.options.history.location).toBe('/priorites')
  })

  it('sans page d’origine connue, revient au planning', async () => {
    const { router, live } = setup()
    await router.push('/recherche?q=jury')
    await live.leave()
    expect(router.currentRoute.value.fullPath).toBe('/')
  })
})

describe('scrollBehavior', () => {
  const route = (path: string) => ({ path }) as never
  it('haut de page pour une nouvelle page, position gardée au retour et dans la même page', () => {
    expect(scrollBehavior(route('/bilan'), route('/'), null)).toEqual({ top: 0 })
    expect(scrollBehavior(route('/'), route('/recherche'), { left: 0, top: 420 })).toEqual({
      left: 0,
      top: 420,
    })
    expect(scrollBehavior(route('/recherche'), route('/recherche'), null)).toBe(false)
  })
})
