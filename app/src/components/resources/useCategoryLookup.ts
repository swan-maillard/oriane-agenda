import type { Uuid } from '@oriane/domain'
import { useDataStore } from '@/stores/data'
import type { PaletteKey } from '@/styles/palette'

/** Name and colour of a category, or null for « sans catégorie ». */
export function useCategoryLookup() {
  const data = useDataStore()
  return (id: Uuid | null): { name: string; color: PaletteKey } | null => {
    const c = id ? data.categories.find((x) => x.id === id) : undefined
    return c ? { name: c.name, color: c.color as PaletteKey } : null
  }
}
