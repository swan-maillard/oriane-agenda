import { watchEffect } from 'vue'
import { useDataStore } from '@/stores/data'

/** Puts the density setting on `<html>`; the colour mode is read by each view (`colorKeyFor`). */
export function useAppearance(): void {
  const data = useDataStore()
  watchEffect(() => {
    document.documentElement.classList.toggle(
      'density-compact',
      data.settings.density === 'compact',
    )
  })
}
