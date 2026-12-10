import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createMemoryHistory, createRouter, type Router } from 'vue-router'
import { setupData, teardownData } from '@/data/__tests__/harness'
import { useLockStore } from '@/stores/lock'
import { installLockGuard, resetBoot } from '../guard'
import { safeRedirect } from '../redirect'

const Page = { template: '<p />' }

function makeRouter(): Router {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/', name: 'planning', component: Page },
      { path: '/priorites', name: 'priorites', component: Page },
    ],
  })
  installLockGuard(router)
  return router
}

beforeEach(resetBoot)
afterEach(teardownData)

describe('garde du verrou', () => {
  it('demande de choisir un PIN au premier lancement', async () => {
    setupData()
    const router = makeRouter()
    await router.push('/priorites')
    expect(router.currentRoute.value.name).toBe('setup-pin')
  })

  it('verrouille au lancement et revient ensuite à l’écran demandé', async () => {
    setupData()
    const router = makeRouter()
    await router.push('/')
    const lock = useLockStore()
    await lock.setupPin('2468')
    lock.acknowledgeRecovery()
    lock.lock()
    await router.push('/priorites')
    expect(router.currentRoute.value.name).toBe('unlock')
    expect(router.currentRoute.value.query.redirect).toBe('/priorites')
    await router.push({ name: 'forgot-pin' })
    expect(router.currentRoute.value.name).toBe('forgot-pin')
    await lock.unlock('2468')
    await router.push({ name: 'unlock', query: { redirect: '/priorites' } })
    expect(router.currentRoute.value.path).toBe('/priorites')
  })

  it('renvoie au déverrouillage quand l’agenda se verrouille sur un écran', async () => {
    setupData()
    const router = makeRouter()
    await router.push('/')
    const lock = useLockStore()
    await lock.setupPin('2468')
    lock.acknowledgeRecovery()
    await router.push('/priorites')
    lock.lock()
    await vi.advanceTimersByTimeAsync(0)
    expect(router.currentRoute.value.name).toBe('unlock')
  })

  it('montre la récupération quand le fichier est illisible', async () => {
    setupData('{ abîmé')
    const router = makeRouter()
    await router.push('/')
    expect(router.currentRoute.value.name).toBe('unreadable')
  })

  it('ne suit une redirection que sur le même site', () => {
    expect(safeRedirect('/suivis')).toBe('/suivis')
    expect(safeRedirect('//evil.example')).toBe('/')
    expect(safeRedirect('https://evil.example')).toBe('/')
  })
})
