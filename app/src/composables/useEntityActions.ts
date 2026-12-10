import {
  editFutureOccurrences,
  pauseRule,
  resumeRule,
  type Absence,
  type Category,
  type ISODate,
  type MessageTemplate,
  type Recurrence,
  type ResourceLink,
  type RuleChanges,
  type Settings,
  type Uuid,
} from '@oriane/domain'
import { dispatch } from '@/data/commands'
import { flushSave } from '@/data/save'
import { useDataStore } from '@/stores/data'

type Failure = { error: string }
type Input<T extends { id: Uuid; updatedAt: string }> = Omit<T, 'id' | 'updatedAt'> & { id?: Uuid }

const nextPosition = (items: readonly { position: number }[]): number =>
  items.reduce((max, i) => Math.max(max, i.position), -1) + 1

export function useCategoryActions() {
  const data = useDataStore()
  return {
    upsert(input: {
      id?: Uuid
      name: string
      color: Category['color']
    }): { error: string } | Category {
      const name = input.name.trim()
      if (name === '' || name.length > 60) return { error: 'name_required' }
      const taken = data.categories.some(
        (c) => c.id !== input.id && c.name.toLowerCase() === name.toLowerCase(),
      )
      if (taken) return { error: 'name_taken' }
      const old = data.categories.find((c) => c.id === input.id)
      const category: Category = {
        id: input.id ?? data.ctx().newId(),
        name,
        color: input.color,
        position: old?.position ?? nextPosition(data.categories),
        updatedAt: new Date().toISOString(),
      }
      dispatch('category.upsert', { category })
      return category
    },
    delete: (id: Uuid) => dispatch('category.delete', { id }),
    reorder: (ids: Uuid[]) => dispatch('category.reorder', { ids }),
  }
}

export function useRecurrenceActions() {
  const data = useDataStore()
  const find = (id: Uuid): Recurrence | undefined => data.recurrences.find((r) => r.id === id)
  return {
    upsert(recurrence: Recurrence) {
      dispatch('recurrence.upsert', {
        recurrence: { ...recurrence, updatedAt: new Date().toISOString() },
      })
    },
    delete: (id: Uuid) => dispatch('recurrence.delete', { id }),
    pause(id: Uuid, from: ISODate, until: ISODate | null): Failure | undefined {
      const rule = find(id)
      if (!rule) return { error: 'not_found' }
      dispatch('recurrence.upsert', { recurrence: pauseRule(rule, from, until, new Date()) })
    },
    resume(id: Uuid): Failure | undefined {
      const rule = find(id)
      if (!rule) return { error: 'not_found' }
      const ctx = data.ctx()
      dispatch('recurrence.upsert', { recurrence: resumeRule(rule, ctx.today, ctx.now) })
    },
    /** « Toutes les occurrences futures » : close the rule, start a new one, update the tasks. */
    editFuture(id: Uuid, fromDate: ISODate, changes: RuleChanges): Failure | undefined {
      const rule = find(id)
      if (!rule) return { error: 'not_found' }
      const r = editFutureOccurrences(rule, fromDate, changes, data.tasks, data.ctx())
      dispatch('recurrence.upsert', { recurrence: r.closedRule })
      dispatch('recurrence.upsert', { recurrence: r.newRule })
      for (const t of r.updatedTasks) dispatch('task.upsert', t)
    },
  }
}

export function useAbsenceActions() {
  const data = useDataStore()
  return {
    upsert(input: Input<Absence>): Absence {
      const absence: Absence = {
        ...input,
        id: input.id ?? data.ctx().newId(),
        updatedAt: new Date().toISOString(),
      }
      dispatch('absence.upsert', { absence })
      return absence
    },
    delete: (id: Uuid) => dispatch('absence.delete', { id }),
  }
}

export function useResourceActions() {
  const data = useDataStore()
  return {
    upsert(input: Omit<Input<ResourceLink>, 'position'> & { position?: number }): ResourceLink {
      const resource: ResourceLink = {
        ...input,
        id: input.id ?? data.ctx().newId(),
        position: input.position ?? nextPosition(data.resources),
        updatedAt: new Date().toISOString(),
      }
      dispatch('resource.upsert', { resource })
      return resource
    },
    delete: (id: Uuid) => dispatch('resource.delete', { id }),
  }
}

export function useTemplateActions() {
  const data = useDataStore()
  return {
    upsert(
      input: Omit<Input<MessageTemplate>, 'position'> & { position?: number },
    ): MessageTemplate {
      const template: MessageTemplate = {
        ...input,
        id: input.id ?? data.ctx().newId(),
        position: input.position ?? nextPosition(data.templates),
        updatedAt: new Date().toISOString(),
      }
      dispatch('template.upsert', { template })
      return template
    },
    delete: (id: Uuid) => dispatch('template.delete', { id }),
  }
}

/** Applies a setting at once; the file is written with the other changes. */
export function useSettingsActions() {
  return {
    set: (patch: Partial<Settings>) => void dispatch('settings.set', { settings: patch }),
    /** Writes the file now (before a backup that must see the new settings). */
    flush: (): Promise<void> => flushSave(),
  }
}
