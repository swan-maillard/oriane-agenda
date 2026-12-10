import { reactive } from 'vue'

export type Toast = {
  id: number
  message: string
  actionLabel: string
  onAction?: () => void
  /** Milliseconds before it hides; never under 8 s (RGAA 13.1). */
  duration: number
}

const MIN_DURATION = 8000
const toasts = reactive<Toast[]>([])
let nextId = 1

function dismiss(id: number) {
  const index = toasts.findIndex((toast) => toast.id === id)
  if (index >= 0) toasts.splice(index, 1)
}

/** One discreet bandeau at a time: a new one replaces the previous. */
function push(toast: {
  message: string
  actionLabel?: string
  onAction?: () => void
  duration?: number
}) {
  toasts.splice(0, toasts.length, {
    id: nextId++,
    message: toast.message,
    actionLabel: toast.actionLabel ?? 'Annuler',
    onAction: toast.onAction,
    duration: Math.max(toast.duration ?? MIN_DURATION, MIN_DURATION),
  })
}

export function useToasts() {
  return { toasts, push, dismiss }
}
