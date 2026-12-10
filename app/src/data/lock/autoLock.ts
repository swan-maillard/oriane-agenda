import { watch } from 'vue'
import { useDataStore } from '@/stores/data'
import { useLockStore } from '@/stores/lock'

const ACTIVITY = ['pointerdown', 'pointermove', 'keydown', 'wheel', 'touchstart'] as const

/**
 * Locks after `settings.autoLockMinutes` without pointer or keyboard activity, and when the
 * window comes back after being hidden that long. `0` turns it off.
 */
export function installAutoLock(): () => void {
  const lock = useLockStore()
  const data = useDataStore()
  const delayMs = (): number => Math.max(0, data.settings.autoLockMinutes) * 60_000
  let timer: ReturnType<typeof setTimeout> | undefined
  let lastArm = 0
  let hiddenAt: number | null = null

  function arm(): void {
    clearTimeout(timer)
    timer = undefined
    lastArm = Date.now()
    if (delayMs() > 0 && lock.status === 'unlocked') timer = setTimeout(lock.lock, delayMs())
  }

  // pointermove fires often: the timer is set again at most once a second.
  const onActivity = (): void => {
    if (Date.now() - lastArm >= 1000) arm()
  }

  const onVisibility = (): void => {
    if (document.visibilityState === 'hidden') {
      hiddenAt = Date.now()
      return
    }
    const away = hiddenAt === null ? 0 : Date.now() - hiddenAt
    hiddenAt = null
    if (delayMs() > 0 && away >= delayMs()) lock.lock()
    else arm()
  }

  for (const type of ACTIVITY) window.addEventListener(type, onActivity, { passive: true })
  document.addEventListener('visibilitychange', onVisibility)
  const stop = watch([() => lock.status, delayMs], arm, { immediate: true })

  return () => {
    stop()
    clearTimeout(timer)
    for (const type of ACTIVITY) window.removeEventListener(type, onActivity)
    document.removeEventListener('visibilitychange', onVisibility)
  }
}
