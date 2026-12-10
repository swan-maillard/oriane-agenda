import { ref } from 'vue'
import { isValidPin } from '@/data/lock/crypto'
import { PIN_FORMAT, PIN_MISMATCH } from './lockMessages'

/** A new PIN typed twice; `check()` gives the sentence to show, `''` when it is fine. */
export function useNewPin() {
  const pin = ref('')
  const confirm = ref('')
  function check(): string {
    pin.value = pin.value.trim()
    confirm.value = confirm.value.trim()
    if (!isValidPin(pin.value)) return PIN_FORMAT
    if (pin.value !== confirm.value) return PIN_MISMATCH
    return ''
  }
  function clear(): void {
    pin.value = ''
    confirm.value = ''
  }
  return { pin, confirm, check, clear }
}
