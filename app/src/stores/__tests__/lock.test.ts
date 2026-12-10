import { afterEach, describe, expect, it, vi } from 'vitest'
import { readyStore, setupData, teardownData, written } from '@/data/__tests__/harness'
import { installAutoLock } from '@/data/lock/autoLock'
import { flushSave } from '@/data/save'
import { useLockStore, waitSeconds } from '../lock'

afterEach(teardownData)

async function withPin(pin = '2468') {
  const storage = setupData()
  const data = readyStore()
  const lock = useLockStore()
  expect(await lock.setupPin(pin)).toEqual({ ok: true })
  const code = lock.recoveryCode!
  lock.acknowledgeRecovery()
  return { storage, data, lock, code }
}

describe('verrou par code PIN', () => {
  it('choisit un PIN, montre un code de secours une fois, puis déverrouille', async () => {
    const { storage, lock, code } = await withPin()
    expect(code).toMatch(/^[A-Z2-9]{4}(-[A-Z2-9]{4}){3}$/)
    expect(lock.recoveryCode).toBeNull()
    expect(lock.status).toBe('unlocked')
    const saved = written(storage).lock!
    expect(saved.iterations).toBe(210_000)
    expect(JSON.stringify(saved)).not.toContain('2468')
    lock.lock()
    expect(lock.status).toBe('locked')
    expect(await lock.unlock('2468')).toEqual({ ok: true })
    expect(lock.status).toBe('unlocked')
  })

  it('refuse un PIN qui ne fait pas 4 à 8 chiffres', async () => {
    setupData()
    readyStore()
    expect(await useLockStore().setupPin('12a4')).toEqual({ ok: false, error: 'invalid_pin' })
    expect(await useLockStore().setupPin('123')).toEqual({ ok: false, error: 'invalid_pin' })
  })

  it('fait attendre après 5 erreurs, 30 s puis le double, 15 min au plus', async () => {
    expect([4, 5, 6, 7, 20].map(waitSeconds)).toEqual([0, 30, 60, 120, 900])
    const { storage, lock } = await withPin()
    lock.lock()
    for (let i = 0; i < 4; i++)
      expect(await lock.unlock('0000')).toEqual({ ok: false, error: 'wrong' })
    const fifth = await lock.unlock('0000')
    expect(fifth).toEqual({ ok: false, error: 'blocked', retryAt: '2026-12-10T09:00:30.000Z' })
    // Even the right PIN waits, and the wait survives a restart (it is in the file).
    expect((await lock.unlock('2468')).ok).toBe(false)
    expect(written(storage).lock?.failedAttempts).toBe(5)
    vi.setSystemTime(new Date('2026-12-10T09:00:31Z'))
    expect(await lock.unlock('2468')).toEqual({ ok: true })
    await flushSave()
    expect(written(storage).lock).toMatchObject({ failedAttempts: 0, blockedUntil: null })
  })

  it('remplace un PIN oublié avec le code de secours, et donne un nouveau code', async () => {
    const { lock, code } = await withPin()
    lock.lock()
    const typed = code.toLowerCase().replaceAll('-', ' ')
    expect(await lock.resetWithRecovery('AAAA-AAAA-AAAA-AAAA', '1357')).toMatchObject({
      ok: false,
      error: 'wrong',
    })
    expect(await lock.resetWithRecovery(typed, '1357')).toEqual({ ok: true })
    expect(lock.recoveryCode).not.toBe(code)
    lock.acknowledgeRecovery()
    lock.lock()
    expect((await lock.unlock('2468')).ok).toBe(false)
    expect((await lock.unlock('1357')).ok).toBe(true)
  })

  it('change le PIN avec le PIN actuel, en gardant le code de secours', async () => {
    const { lock, code } = await withPin()
    expect((await lock.changePin('0000', '1357')).ok).toBe(false)
    expect(await lock.changePin('2468', '1357')).toEqual({ ok: true })
    lock.lock()
    expect((await lock.unlock('1357')).ok).toBe(true)
    lock.lock()
    expect((await lock.resetWithRecovery(code, '9999')).ok).toBe(true)
  })

  it('se verrouille après le délai sans activité, et pas avant', async () => {
    const { data, lock } = await withPin()
    data.settings.autoLockMinutes = 2
    const stop = installAutoLock()
    await vi.advanceTimersByTimeAsync(90_000)
    window.dispatchEvent(new Event('keydown'))
    await vi.advanceTimersByTimeAsync(90_000)
    expect(lock.status).toBe('unlocked')
    await vi.advanceTimersByTimeAsync(30_000)
    expect(lock.status).toBe('locked')
    stop()
  })

  it('ne se verrouille jamais avec un délai à 0', async () => {
    const { data, lock } = await withPin()
    data.settings.autoLockMinutes = 0
    const stop = installAutoLock()
    await vi.advanceTimersByTimeAsync(24 * 3_600_000)
    expect(lock.status).toBe('unlocked')
    stop()
  })
})
