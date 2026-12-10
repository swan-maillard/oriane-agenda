import type { Recurrence } from '@oriane/domain'
import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { dispatch } from '@/data/commands'
import { useDataStore } from '@/stores/data'
import RecurrencesEditor from '../RecurrencesEditor.vue'

vi.mock('@/data/commands', () => ({ dispatch: vi.fn() }))

const rule = (id: string, title: string, over: Partial<Recurrence> = {}): Recurrence =>
  ({
    id,
    template: { title },
    frequency: 'weekly',
    weekdays: [],
    monthDay: null,
    startDate: '2026-01-05',
    endDate: null,
    nonWorkingRule: 'postpone',
    pausedFrom: null,
    pausedUntil: null,
    ...over,
  }) as Recurrence

describe('RecurrencesEditor', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.mocked(dispatch).mockClear()
    useDataStore().recurrences = [
      rule('r1', 'Relancer les stages'),
      rule('r2', 'Point mensuel', { pausedFrom: '2026-01-10' }),
      rule('r3', 'Terminée', { endDate: '2020-01-01' }),
    ]
  })

  it('liste les répétitions en cours, suspendues ou non, et pas les terminées', () => {
    const text = mount(RecurrencesEditor).text()
    expect(text).toContain('Relancer les stages')
    expect(text).toContain('Point mensuel')
    expect(text).toContain('Suspendue à partir du')
    expect(text).not.toContain('Terminée')
  })

  it('propose Reprendre pour une suspendue et Suspendre pour les autres', async () => {
    const wrapper = mount(RecurrencesEditor)
    await wrapper
      .get('button[aria-label="Reprendre la répétition : Point mensuel"]')
      .trigger('click')
    expect(dispatch).toHaveBeenCalledWith(
      'recurrence.upsert',
      expect.objectContaining({
        recurrence: expect.objectContaining({ id: 'r2', pausedUntil: expect.any(String) }),
      }),
    )
    await wrapper
      .get('button[aria-label="Suspendre la répétition : Relancer les stages"]')
      .trigger('click')
    expect(dispatch).toHaveBeenCalledTimes(2)
  })
})
