import type { LockResult } from '@/stores/lock'

/** « 30 secondes », « 2 minutes », rounded up. */
export function waitText(seconds: number): string {
  if (seconds < 60) {
    const n = Math.max(1, Math.ceil(seconds))
    return `${n} ${n > 1 ? 'secondes' : 'seconde'}`
  }
  const m = Math.ceil(seconds / 60)
  return `${m} ${m > 1 ? 'minutes' : 'minute'}`
}

export const PIN_MISMATCH = 'Saisissez deux fois le même code PIN.'
export const PIN_FORMAT = 'Le code PIN compte de 4 à 8 chiffres.'

/** French sentence for a refused PIN or recovery code; `''` when it worked. */
export function lockMessage(result: LockResult, what: 'pin' | 'recovery', now = new Date()) {
  if (result.ok) return ''
  switch (result.error) {
    case 'blocked': {
      const seconds = (Date.parse(result.retryAt) - now.getTime()) / 1000
      return `Trop d'essais. Réessayez dans ${waitText(seconds)}.`
    }
    case 'invalid_pin':
      return PIN_FORMAT
    case 'no_pin':
      return "Aucun code PIN n'est encore choisi."
    case 'wrong':
      return what === 'pin'
        ? 'Ce code PIN ne correspond pas. Réessayez.'
        : 'Ce code de secours ne correspond pas. Vérifiez-le, puis réessayez.'
  }
}
