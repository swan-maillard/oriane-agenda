import type { Task } from '@oriane/domain'
import { shallowRef } from 'vue'
import type { CardPlace } from './moveTask'

export interface MoveRequest {
  task: Task
  from: CardPlace
  source: () => readonly Task[]
}

/** The card whose « Déplacer… » is open; the planning page mounts the dialog once. */
export const moveRequest = shallowRef<MoveRequest | null>(null)

export function openMoveDialog(task: Task, from: CardPlace, source: () => readonly Task[]): void {
  moveRequest.value = { task, from, source }
}
