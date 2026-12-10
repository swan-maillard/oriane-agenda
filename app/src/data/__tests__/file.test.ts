import { defaultSettings } from '@oriane/domain'
import { describe, expect, it } from 'vitest'
import { emptyFile, parseFile, serializeFile } from '../file'
import { NOW } from './harness'

describe('lecture du fichier', () => {
  it('lit un fichier qui garde l’ancienne zone des jours fériés et l’oublie', () => {
    const file = emptyFile(NOW)
    const raw = serializeFile({
      ...file,
      settings: { ...file.settings, holidayZone: 'alsace-moselle', fridayReviewHour: 16 },
    } as typeof file)
    const { settings } = parseFile(raw)
    expect(settings).not.toHaveProperty('holidayZone')
    expect(settings.fridayReviewHour).toBe(16)
    expect(settings.workdays).toEqual(defaultSettings.workdays)
  })

  it('refuse des réglages qui ne sont pas un objet', () => {
    const raw = JSON.stringify({ ...emptyFile(NOW), settings: 'non' })
    expect(() => parseFile(raw)).toThrow()
  })
})
