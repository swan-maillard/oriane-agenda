import { defineStore } from 'pinia'
import { ref } from 'vue'
import {
  hashSecret,
  isValidPin,
  newRecoveryCode,
  newSalt,
  normalizeRecoveryCode,
  PIN_ITERATIONS,
  sameHash,
} from '@/data/lock/crypto'
import type { LockRecord } from '@/data/file'
import { flushSave, scheduleSave } from '@/data/save'
import { useDataStore } from './data'

/** `setup`: no PIN yet (or the recovery code is still on screen after the first one). */
export type LockStatus = 'setup' | 'locked' | 'unlocked'

export type LockResult =
  | { ok: true }
  | { ok: false; error: 'wrong' | 'invalid_pin' | 'no_pin' }
  | { ok: false; error: 'blocked'; retryAt: string }

export const FREE_ATTEMPTS = 5
const FIRST_WAIT_S = 30
const MAX_WAIT_S = 15 * 60

/** Wait after the `failed`-th wrong try: none for the first 4, then 30 s doubling, 15 min max. */
export function waitSeconds(failed: number): number {
  if (failed < FREE_ATTEMPTS) return 0
  return Math.min(FIRST_WAIT_S * 2 ** (failed - FREE_ATTEMPTS), MAX_WAIT_S)
}

export const useLockStore = defineStore('lock', () => {
  const data = useDataStore()
  const status = ref<LockStatus>(data.lock ? 'locked' : 'setup')
  /** Shown once, right after it is made; forgotten by `acknowledgeRecovery`. */
  const recoveryCode = ref<string | null>(null)

  /** After the file is read or replaced: locked when there is a PIN. */
  function sync(): void {
    status.value = data.lock ? 'locked' : 'setup'
    recoveryCode.value = null
  }

  async function save(record: LockRecord): Promise<void> {
    data.lock = record
    scheduleSave()
    await flushSave()
  }

  function blocked(record: LockRecord, now: Date): LockResult | null {
    if (record.blockedUntil && Date.parse(record.blockedUntil) > now.getTime()) {
      return { ok: false, error: 'blocked', retryAt: record.blockedUntil }
    }
    return null
  }

  /** Checks a PIN or recovery code, counting wrong tries in the file. */
  async function check(
    secret: string,
    field: 'pinHash' | 'recoveryHash',
    now: Date,
  ): Promise<LockResult> {
    const record = data.lock
    if (!record) return { ok: false, error: 'no_pin' }
    const wait = blocked(record, now)
    if (wait) return wait
    const hash = await hashSecret(secret, record.salt, record.iterations)
    if (sameHash(hash, record[field])) {
      if (record.failedAttempts > 0 || record.blockedUntil) {
        await save({ ...record, failedAttempts: 0, blockedUntil: null })
      }
      return { ok: true }
    }
    const failedAttempts = record.failedAttempts + 1
    const seconds = waitSeconds(failedAttempts)
    const blockedUntil = seconds ? new Date(now.getTime() + seconds * 1000).toISOString() : null
    await save({ ...record, failedAttempts, blockedUntil })
    return blockedUntil
      ? { ok: false, error: 'blocked', retryAt: blockedUntil }
      : { ok: false, error: 'wrong' }
  }

  /** New PIN and new recovery code; the code is returned and kept in `recoveryCode`. */
  async function writeSecrets(pin: string, keepRecovery?: string): Promise<string | null> {
    const salt = keepRecovery ? data.lock!.salt : newSalt()
    const iterations = keepRecovery ? data.lock!.iterations : PIN_ITERATIONS
    const code = keepRecovery ? null : newRecoveryCode()
    const pinHash = await hashSecret(pin, salt, iterations)
    const recoveryHash =
      keepRecovery ?? (await hashSecret(normalizeRecoveryCode(code!), salt, iterations))
    await save({ pinHash, recoveryHash, salt, iterations, failedAttempts: 0, blockedUntil: null })
    recoveryCode.value = code
    return code
  }

  async function setupPin(pin: string): Promise<LockResult> {
    if (data.lock) return { ok: false, error: 'wrong' }
    if (!isValidPin(pin)) return { ok: false, error: 'invalid_pin' }
    await writeSecrets(pin)
    return { ok: true }
  }

  async function unlock(pin: string, now = new Date()): Promise<LockResult> {
    const result = await check(pin, 'pinHash', now)
    if (result.ok) status.value = 'unlocked'
    return result
  }

  function lock(): void {
    if (status.value !== 'unlocked') return
    status.value = 'locked'
    void flushSave()
  }

  async function changePin(current: string, next: string, now = new Date()) {
    if (!isValidPin(next)) return { ok: false, error: 'invalid_pin' } as LockResult
    const result = await check(current, 'pinHash', now)
    if (result.ok) await writeSecrets(next, data.lock!.recoveryHash)
    return result
  }

  /** « Code PIN oublié ? » : the recovery code sets a new PIN and a new recovery code. */
  async function resetWithRecovery(code: string, newPin: string, now = new Date()) {
    if (!isValidPin(newPin)) return { ok: false, error: 'invalid_pin' } as LockResult
    const result = await check(normalizeRecoveryCode(code), 'recoveryHash', now)
    if (result.ok) await writeSecrets(newPin)
    return result
  }

  /** « J'ai noté le code » : the code leaves the screen and the agenda opens. */
  function acknowledgeRecovery(): void {
    recoveryCode.value = null
    status.value = 'unlocked'
  }

  return {
    status,
    recoveryCode,
    sync,
    setupPin,
    unlock,
    lock,
    changePin,
    resetWithRecovery,
    acknowledgeRecovery,
  }
})
