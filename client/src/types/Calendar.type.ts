export type CalendarMode = 'week' | 'month'

export type CalendarViewState =
  | 'calendar'
  | 'tabs'
  | 'dayEntries'
  | 'modal'

export interface CalendarSnapshot {
  mode: CalendarMode
  currentDate: string
}
