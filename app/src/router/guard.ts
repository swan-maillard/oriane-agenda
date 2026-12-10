import { watch, watchEffect } from 'vue'
import type { RouteLocationNormalized, RouteRecordRaw, Router } from 'vue-router'
import { shellStatus } from '@/components/shell/useShellPrefs'
import { openData } from '@/data/session'
import { useDataStore } from '@/stores/data'
import { useLockStore } from '@/stores/lock'
import { safeRedirect } from './redirect'

/** Screens shown without the shell: the lock and the recovery of an unreadable file. */
export const lockRoutes: RouteRecordRaw[] = [
  {
    path: '/verrou',
    name: 'unlock',
    component: () => import('@/pages/lock/UnlockPage.vue'),
    meta: { lock: true, title: 'Déverrouiller' },
  },
  {
    path: '/premier-code',
    name: 'setup-pin',
    component: () => import('@/pages/lock/SetupPinPage.vue'),
    meta: { lock: true, title: 'Choisir un code PIN' },
  },
  {
    path: '/code-oublie',
    name: 'forgot-pin',
    component: () => import('@/pages/lock/ForgotPinPage.vue'),
    meta: { lock: true, title: 'Code PIN oublié' },
  },
  {
    path: '/fichier-illisible',
    name: 'unreadable',
    component: () => import('@/pages/lock/UnreadablePage.vue'),
    meta: { lock: true, title: 'Fichier illisible' },
  },
]

const withRedirect = (to: RouteLocationNormalized) =>
  to.fullPath === '/' || to.meta.lock === true ? {} : { redirect: to.fullPath }

let booting: Promise<void> | null = null

/** Reads the file once, then sets the lock from it. */
export function bootData(): Promise<void> {
  booting ??= openData()
    .catch(() => {})
    .then(() => useLockStore().sync())
  return booting
}

/** Tests: read the file again on the next navigation. */
export function resetBoot(): void {
  booting = null
}

/**
 * Adds the lock routes; sends to the PIN setup, the unlock screen or the recovery of an unreadable
 * file as needed, and back to the screen asked for once unlocked. Call once after `app.use(pinia)`.
 */
export function installLockGuard(router: Router): () => void {
  const data = useDataStore()
  const lock = useLockStore()
  for (const route of lockRoutes) {
    if (!router.hasRoute(route.name!)) router.addRoute(route)
  }

  router.beforeEach(async (to) => {
    await bootData()
    if (data.status !== 'ready') return to.name === 'unreadable' ? true : { name: 'unreadable' }
    if (lock.status === 'setup') return to.name === 'setup-pin' ? true : { name: 'setup-pin' }
    if (lock.status === 'locked') {
      if (to.name === 'unlock' || to.name === 'forgot-pin') return true
      return { name: 'unlock', query: withRedirect(to) }
    }
    return to.meta.lock === true ? safeRedirect(to.query.redirect) : true
  })

  // The shell only shows these; the stores drive them.
  shellStatus.lock = () => lock.lock()
  const stopShell = watchEffect(() => (shellStatus.saveFailed = data.saveError !== null))

  // Locked on a screen (inactivity, « Verrouiller »): to the unlock screen, same place afterwards.
  const stop = watch(
    () => lock.status,
    (status) => {
      const current = router.currentRoute.value
      if (status === 'locked' && current.meta.lock !== true && current.matched.length > 0) {
        void router.replace({ name: 'unlock', query: withRedirect(current) })
      }
    },
  )
  return () => {
    stop()
    stopShell()
  }
}
