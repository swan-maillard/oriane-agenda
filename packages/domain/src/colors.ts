import type { Category, ColorMode, PaletteKey, Priority, Task, TaskStatus } from './model'

/** Colour key of a task with no category in the « category » mode. */
export const NEUTRAL_COLOR = 'neutre'
export type TaskColorKey = PaletteKey | typeof NEUTRAL_COLOR

/** §11.3 initial proposals. */
export const PRIORITY_COLORS: Record<Priority, PaletteKey> = {
  urgent: 'rose-bonbon',
  moderate: 'jaune-vanille',
  low: 'vert-menthe',
}

export const STATUS_COLORS: Record<TaskStatus, PaletteKey> = {
  todo: 'bleu-ciel',
  follow: 'lilas',
  done: 'vert-menthe',
}

/** §11.3: the colour changes the look only, never the task. */
export function taskColorKey(
  task: Task,
  mode: ColorMode,
  categories: readonly Category[],
): TaskColorKey {
  if (mode === 'priority') return PRIORITY_COLORS[task.priority]
  if (mode === 'status') return STATUS_COLORS[task.status]
  const category = categories.find((c) => c.id === task.categoryId)
  return category ? category.color : NEUTRAL_COLOR
}
