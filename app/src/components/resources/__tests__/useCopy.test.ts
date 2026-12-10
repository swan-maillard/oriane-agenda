import { afterEach, describe, expect, it, vi } from 'vitest'
import { useToasts } from '@/components/ui/useToasts'
import { useCopy } from '../useCopy'

afterEach(() => {
  vi.unstubAllGlobals()
  useToasts().toasts.splice(0)
})

describe('copie dans le presse-papiers', () => {
  it('copie le texte et le dit dans un bandeau', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined)
    vi.stubGlobal('navigator', { clipboard: { writeText } })
    expect(await useCopy()('Bonjour', 'Message copié.')).toBe(true)
    expect(writeText).toHaveBeenCalledWith('Bonjour')
    expect(useToasts().toasts[0]?.message).toBe('Message copié.')
  })

  it('dit de copier à la main quand le navigateur refuse', async () => {
    vi.stubGlobal('navigator', {
      clipboard: { writeText: vi.fn().mockRejectedValue(new Error('refusé')) },
    })
    expect(await useCopy()('Bonjour', 'Message copié.')).toBe(false)
    expect(useToasts().toasts[0]?.message).toContain('Sélectionnez le texte')
  })
})
