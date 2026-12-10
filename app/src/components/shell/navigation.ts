import {
  CalendarRange,
  ChartNoAxesColumn,
  CircleCheckBig,
  Eye,
  Flag,
  Library,
  Settings,
  Tags,
  type LucideIcon,
} from 'lucide-vue-next'
import { isLate, type ISODate, type Task } from '@oriane/domain'

export type NavEntry = { name: string; path: string; title: string; icon: LucideIcon }

/** The sidebar entries, in the order of specs §7.1; the calendar is the planning's month (D12). */
export const NAVIGATION: NavEntry[] = [
  { name: 'planning', path: '/', title: 'Planning', icon: CalendarRange },
  { name: 'priorites', path: '/priorites', title: 'Priorités', icon: Flag },
  { name: 'suivis', path: '/suivis', title: 'Suivis', icon: Eye },
  { name: 'categories', path: '/categories', title: 'Catégories', icon: Tags },
  { name: 'terminees', path: '/terminees', title: 'Tâches terminées', icon: CircleCheckBig },
  { name: 'ressources', path: '/ressources', title: 'Ressources', icon: Library },
  { name: 'bilan', path: '/bilan', title: 'Bilan', icon: ChartNoAxesColumn },
  { name: 'parametres', path: '/parametres', title: 'Paramètres', icon: Settings },
]

/** Pages whose lists ignore the task filters: the top bar hides « Filtres » there. */
export const UNFILTERED_PATHS = ['/ressources', '/bilan', '/parametres']

/** Discreet counts beside a sidebar entry, with their spoken wording. */
export function navBadges(
  tasks: readonly Task[],
  today: ISODate,
): Partial<Record<string, { count: number; label: string; late: boolean }>> {
  const follow = tasks.filter((t) => t.deletedAt === null && t.status === 'follow')
  if (follow.length === 0) return {}
  const late = follow.filter((t) => isLate(t, today)).length
  const all = `${follow.length} ${follow.length > 1 ? 'suivis' : 'suivi'}`
  return {
    suivis: {
      count: follow.length,
      label: late > 0 ? `${all}, dont ${late} en retard` : all,
      late: late > 0,
    },
  }
}
