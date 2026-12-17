// Types
import type { ComputedRef, CSSProperties, Ref, ShallowRef } from 'vue'
import type { CalendarCategory, CalendarFormatter, CalendarTimestamp } from '@/components/VCalendar/calendar.types'
import type { VTimestampInput } from '@/components/VCalendar/util/timestamp.types'
import type { ColorValue } from '@/composables/color.types'
import type { LocaleInstance, LocaleMessages, LocaleOptions } from '@/composables/locale.types'
import type { VuetifyComponent } from '@/util/defineComponent.types'

export interface VCalendarWeeklyProps {
  color?: string
  dayFormat?: CalendarFormatter
  end?: unknown
  firstDayOfWeek?: string | number
  firstDayOfYear?: string | number
  format?: 'ampm' | '24hr'
  hideHeader?: boolean
  locale?: string
  minWeeks?: number
  monthFormat?: CalendarFormatter
  now?: unknown
  shortMonths?: boolean
  shortWeekdays?: boolean
  showMonthOnFirst?: boolean
  showWeek?: boolean
  start?: string
  type?: 'month' | 'week' | 'day' | '4day' | 'custom-weekly' | 'custom-daily' | 'category'
  weekdayFormat?: CalendarFormatter
  weekdays?: string | number[]
}

type VCalendarWeeklyDefaultKeys =
  | 'dayFormat'
  | 'hideHeader'
  | 'minWeeks'
  | 'shortMonths'
  | 'shortWeekdays'
  | 'showMonthOnFirst'
  | 'showWeek'
  | 'start'
  | 'type'
  | 'weekdayFormat'
  | 'weekdays'

export type VCalendarWeeklyExposed = { times: { now: { date: string, time: string, year: number, month: number, day: number, weekday: number, hour: number, minute: number, hasDay: boolean, hasTime: boolean, past: boolean, present: boolean, future: boolean, category?: CalendarCategory }, today: { date: string, time: string, year: number, month: number, day: number, weekday: number, hour: number, minute: number, hasDay: boolean, hasTime: boolean, past: boolean, present: boolean, future: boolean, category?: CalendarCategory } }, locale: { name: string, decimalSeparator: ShallowRef<string>, numericGroupSeparator: ShallowRef<string>, messages: Ref<LocaleMessages, LocaleMessages>, current: Ref<string, string>, fallback: Ref<string, string>, t: (key: string, ...params: unknown[]) => string, n: (value: number) => string, provide: (props: LocaleOptions) => LocaleInstance, isRtl: Readonly<Ref<boolean, boolean>>, rtl: Ref<Record<string, boolean>, Record<string, boolean>>, rtlClasses: Ref<string, string> }, formatLocale: Readonly<Ref<any, any>>, toTimestampInput: (value: unknown) => VTimestampInput, parsedValue: ComputedRef<CalendarTimestamp>, parsedWeekdays: ComputedRef<number[]>, effectiveWeekdays: ComputedRef<number[]>, weekdaySkips: ComputedRef<number[]>, parsedStart: ComputedRef<CalendarTimestamp>, parsedEnd: ComputedRef<CalendarTimestamp>, dayFormatter: ComputedRef<CalendarFormatter>, weekdayFormatter: ComputedRef<CalendarFormatter>, getColorProps: (colors: { background?: ColorValue, text?: ColorValue }) => { class: string[], style: CSSProperties }, getRelativeClasses: (timestamp: CalendarTimestamp, outside?: boolean) => { 'v-present': boolean, 'v-past': boolean, 'v-future': boolean, 'v-outside': boolean }, getWeekNumber: (timestamp: CalendarTimestamp) => number, getStartOfWeek: (timestamp: CalendarTimestamp) => CalendarTimestamp, getEndOfWeek: (timestamp: CalendarTimestamp) => CalendarTimestamp, getFormatter: (options: Intl.DateTimeFormatOptions) => CalendarFormatter, updateTimes: () => void, days: ComputedRef<CalendarTimestamp[]>, todayWeek: ComputedRef<CalendarTimestamp[]>, monthFormatter: ComputedRef<CalendarFormatter>, isOutside: (day: CalendarTimestamp) => boolean }

export declare const VCalendarWeekly: VuetifyComponent<
  VCalendarWeeklyProps,
  VCalendarWeeklyDefaultKeys,
  {},
  null,
  VCalendarWeeklyExposed
>
export type VCalendarWeekly = InstanceType<typeof VCalendarWeekly>

export {}
