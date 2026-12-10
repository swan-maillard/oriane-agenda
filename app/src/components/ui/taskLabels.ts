import {
  ArrowDown,
  ChevronsUp,
  Circle,
  CircleCheck,
  Equal,
  Eye,
  type LucideIcon,
} from 'lucide-vue-next'
import type { TaskPriority, TaskStatus } from '@/styles/palette'

export const PRIORITY: Record<TaskPriority, { label: string; icon: LucideIcon }> = {
  urgent: { label: 'Urgente', icon: ChevronsUp },
  moderate: { label: 'Modérée', icon: Equal },
  low: { label: 'Faible', icon: ArrowDown },
}

export const STATUS: Record<TaskStatus, { label: string; icon: LucideIcon }> = {
  todo: { label: 'À faire', icon: Circle },
  follow: { label: 'Suivi', icon: Eye },
  done: { label: 'Terminée', icon: CircleCheck },
}
