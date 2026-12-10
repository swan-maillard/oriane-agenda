import type { DayInfo as DomainDayInfo, ISODate, WorkCalendar } from '@oriane/domain'
import type { DayInfo as PickerDayInfo } from '@/components/ui/calendarDates'

/** Short wording of a day off when the calendar has no name for it. */
export const OFF_LABELS: Record<Exclude<DomainDayInfo['kind'], 'workday'>, string> = {
  weekend: 'Non travaillé',
  holiday: 'Férié',
  leave: 'Congé',
  absence: 'Absence',
}

export function offLabel(info: DomainDayInfo): string | null {
  return info.kind === 'workday' ? null : (info.label ?? OFF_LABELS[info.kind])
}

/** The domain calendar in the shape `DateField` marks days with. */
export function pickerDayInfo(cal: WorkCalendar): (date: ISODate) => PickerDayInfo {
  return (date) => {
    const info = cal.dayInfo(date)
    if (info.kind === 'workday') return null
    const label = offLabel(info) ?? ''
    return { kind: info.kind === 'absence' ? 'leave' : info.kind, label }
  }
}
