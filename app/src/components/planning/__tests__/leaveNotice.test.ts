import type { Task } from '@oriane/domain'
import { describe, expect, it } from 'vitest'
import { leaveNoticeText } from '../leaveNotice'

const absence = (kind: 'leave' | 'absence') => ({
  id: 'a',
  kind,
  startDate: '2026-12-21',
  endDate: '2026-12-31',
  label: 'Noël',
  updatedAt: '2026-12-01T00:00:00Z',
})
const t = (id: string) => ({ id, title: id }) as Task

describe('leaveNoticeText', () => {
  it('compte les dates limites au singulier et au pluriel', () => {
    expect(leaveNoticeText({ absence: absence('leave'), tasks: [t('a')] }, '2026-12-10')).toBe(
      'Avant votre congé du lundi 21 décembre : 1 date limite tombe pendant votre absence.',
    )
    expect(
      leaveNoticeText({ absence: absence('absence'), tasks: [t('a'), t('b')] }, '2026-12-10'),
    ).toBe(
      'Avant votre absence du lundi 21 décembre : 2 dates limites tombent pendant votre absence.',
    )
  })
})
