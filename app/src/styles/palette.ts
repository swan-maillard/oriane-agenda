/** Palette keys of a category (data-model.md) and the colour modes of the cards (specs §11.3). */
export const PALETTE_KEYS = [
  'rose-petale',
  'rose-bonbon',
  'lilas',
  'bleu-ciel',
  'bleu-glacier',
  'vert-menthe',
  'vert-pomme',
  'jaune-vanille',
  'orange-abricot',
] as const

export type PaletteKey = (typeof PALETTE_KEYS)[number]
/** A palette key, or the plain paper tone of a card without category (not a category colour). */
export type ToneKey = PaletteKey | 'neutre'
export type ColorMode = 'category' | 'priority' | 'status'
export type TaskStatus = 'todo' | 'follow' | 'done'
export type TaskPriority = 'urgent' | 'moderate' | 'low'

export const PALETTE_LABELS: Record<PaletteKey, string> = {
  'rose-petale': 'Rose pétale',
  'rose-bonbon': 'Rose bonbon',
  lilas: 'Lilas léger',
  'bleu-ciel': 'Bleu ciel',
  'bleu-glacier': 'Bleu glacier',
  'vert-menthe': 'Vert menthe',
  'vert-pomme': 'Vert pomme pâle',
  'jaune-vanille': 'Jaune vanille',
  'orange-abricot': 'Orange abricot',
}

const BY_PRIORITY: Record<TaskPriority, PaletteKey> = {
  urgent: 'rose-bonbon',
  moderate: 'jaune-vanille',
  low: 'vert-menthe',
}

const BY_STATUS: Record<TaskStatus, PaletteKey> = {
  todo: 'bleu-ciel',
  follow: 'lilas',
  done: 'vert-menthe',
}

/** A task without category, in category mode, gets plain paper that no category colour uses. */
export const DEFAULT_KEY: ToneKey = 'neutre'

export function colorKeyFor(
  mode: ColorMode,
  task: { status: TaskStatus; priority: TaskPriority; categoryColor?: PaletteKey | null },
): ToneKey {
  if (mode === 'priority') return BY_PRIORITY[task.priority]
  if (mode === 'status') return BY_STATUS[task.status]
  return task.categoryColor ?? DEFAULT_KEY
}

/** CSS custom properties giving a surface its pastel background, edge and ink. */
export function paletteStyle(key: ToneKey): Record<string, string> {
  return {
    '--tone-bg': `var(--pastel-${key})`,
    '--tone-line': `var(--line-${key})`,
    '--tone-ink': `var(--ink-${key})`,
  }
}
