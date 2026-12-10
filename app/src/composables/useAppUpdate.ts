import { readonly, ref } from 'vue'
import type { AgendaDesktop } from '@/data/storage/desktop'
import { desktopBridge } from '@/data/storage/tauri'

const readyVersion = ref<string | null>(null)
const appVersion = ref<string | null>(null)
let bound: AgendaDesktop | null = null

/** Listens once to the desktop bridge; in the browser there is no update and no version. */
function bind(bridge: AgendaDesktop | undefined): void {
  if (!bridge || bound === bridge) return
  bound = bridge
  bridge.onUpdateReady((version) => {
    readyVersion.value = version
  })
  void bridge.appVersion().then(
    (version) => (appVersion.value = version),
    () => undefined,
  )
}

/** A downloaded version waiting for a restart, and the running version (desktop only). */
export function useAppUpdate(bridge: AgendaDesktop | undefined = desktopBridge()) {
  bind(bridge)
  return {
    readyVersion: readonly(readyVersion),
    appVersion: readonly(appVersion),
    restart: () => bound?.restartToUpdate() ?? Promise.resolve(),
  }
}

/** Tests start from scratch. */
export function resetAppUpdate(): void {
  bound = null
  readyVersion.value = null
  appVersion.value = null
}
