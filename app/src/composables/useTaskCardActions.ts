import type { Task, Uuid } from '@oriane/domain'
import { Copy, RotateCcw, Trash2 } from 'lucide-vue-next'
import { useTaskDialogs } from '@/components/task/taskDialogs'
import { ensureTask } from '@/components/task/taskLookup'
import type { MenuItem } from '@/components/ui/menuItem'
import { useToasts } from '@/components/ui/useToasts'
import { errorMessage } from '@/data/messages'
import { useTaskActions } from './useTaskActions'
import { useTaskSheet } from './useTaskSheet'

/** Extra entries of a card's « … » menu; pass them as `TaskCard`'s `moreItems`. */
export function taskMoreItems(task: Pick<Task, 'status'>): MenuItem[] {
  return [
    ...(task.status === 'done' ? [{ id: 'reopen', label: 'Rouvrir', icon: RotateCcw }] : []),
    { id: 'duplicate', label: 'Dupliquer', icon: Copy },
    { id: 'delete', label: 'Mettre à la corbeille', icon: Trash2, danger: true },
  ]
}

/** The handlers every view binds to `TaskCard` events, so a card behaves the same everywhere. */
export function useTaskCardActions() {
  const actions = useTaskActions()
  const sheet = useTaskSheet()
  const dialogs = useTaskDialogs()

  function report(result: { error: string } | object): void {
    if ('error' in result)
      useToasts().push({ message: errorMessage(result.error), actionLabel: 'OK' })
  }

  return {
    /** Checking completes at once (with « Annuler »); unchecking asks how to reopen (§9.11). */
    onComplete(id: Uuid, done: boolean): void {
      if (!done) return dialogs.open('reopen', id)
      if (ensureTask(id)) report(actions.completeTask(id))
    },
    onOpen: (id: Uuid) => sheet.openTask(id),
    onFollow: (id: Uuid) => dialogs.open('follow', id),
    onPostpone: (id: Uuid) => dialogs.open('postpone', id),
    onReminder: (id: Uuid) => dialogs.open('reminder', id),
    /** `itemId` is the `moreItems` entry chosen; without it, the sheet opens. */
    onMore(id: Uuid, itemId?: string): void {
      if (itemId === 'duplicate') return dialogs.open('duplicate', id)
      if (itemId === 'reopen') return dialogs.open('reopen', id)
      if (itemId === 'delete') {
        if (ensureTask(id)) report(actions.deleteTask(id))
        return
      }
      sheet.openTask(id)
    },
  }
}
