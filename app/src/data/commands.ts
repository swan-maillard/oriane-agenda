import type { Command } from '@oriane/domain'
import { useDataStore } from '@/stores/data'
import { applyCommand } from './apply'
import { scheduleSave } from './save'

/**
 * Applies a change to the data in memory, then plans the write of the file. The domain has
 * already checked the rules. Returns an id for the change.
 */
export function dispatch<T extends Command['type']>(
  type: T,
  payload: Extract<Command, { type: T }>['payload'],
): string {
  applyCommand(useDataStore(), { type, payload } as Command)
  scheduleSave()
  return crypto.randomUUID()
}
