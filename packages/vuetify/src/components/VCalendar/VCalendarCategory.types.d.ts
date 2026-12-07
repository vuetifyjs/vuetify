// Types
import type { ComputedRef, CSSProperties, Ref, ShallowRef, StyleValue } from 'vue'
import type { CalendarCategory, CalendarCategoryTextFunction, CalendarDayBodySlotScope, CalendarFormatter, CalendarTimestamp } from '@/components/VCalendar/calendar.types'
import type { VTime, VTimestampInput } from '@/components/VCalendar/util/timestamp.types'
import type { ColorValue } from '@/composables/color.types'
import type { LocaleInstance, LocaleMessages, LocaleOptions } from '@/composables/locale.types'
import type { VuetifyComponent } from '@/util/defineComponent.types'

export interface VCalendarCategoryProps {
  categories?: string | CalendarCategory[]
  categoryForInvalid?: string
  categoryText?: string | CalendarCategoryTextFunction
  dayFormat?: CalendarFormatter
  end?: unknown
  firstDayOfWeek?: string | number
  firstDayOfYear?: string | number
  firstInterval?: string | number
  firstTime?: VTime
  format?: 'ampm' | '24hr'
  intervalCount?: string | number
  intervalFormat?: CalendarFormatter
  intervalHeight?: string | number
  intervalHighlight?: string | boolean
  intervalMinutes?: string | number
  intervalStyle?: ((interval: CalendarTimestamp) => StyleValue)
  intervalWidth?: string | number
  locale?: string
  maxDays?: number
  now?: unknown
  showIntervalLabel?: ((interval: CalendarTimestamp) => boolean)
  start?: string
  type?: 'month' | 'week' | 'day' | '4day' | 'custom-weekly' | 'custom-daily' | 'category'
  weekdayFormat?: CalendarFormatter
  weekdays?: string | number[]
}

type VCalendarCategoryDefaultKeys =
  | 'categories'
  | 'categoryForInvalid'
  | 'dayFormat'
  | 'firstInterval'
  | 'intervalCount'
  | 'intervalFormat'
  | 'intervalHeight'
  | 'intervalHighlight'
  | 'intervalMinutes'
  | 'intervalStyle'
  | 'intervalWidth'
  | 'maxDays'
  | 'showIntervalLabel'
  | 'start'
  | 'type'
  | 'weekdayFormat'
  | 'weekdays'

export type VCalendarCategoryExposed = { times: { now: { date: string, time: string, year: number, month: number, day: number, weekday: number, hour: number, minute: number, hasDay: boolean, hasTime: boolean, past: boolean, present: boolean, future: boolean, category?: CalendarCategory }, today: { date: string, time: string, year: number, month: number, day: number, weekday: number, hour: number, minute: number, hasDay: boolean, hasTime: boolean, past: boolean, present: boolean, future: boolean, category?: CalendarCategory } }, locale: { name: string, decimalSeparator: ShallowRef<string>, numericGroupSeparator: ShallowRef<string>, messages: Ref<LocaleMessages, LocaleMessages>, current: Ref<string, string>, fallback: Ref<string, string>, t: (key: string, ...params: unknown[]) => string, n: (value: number) => string, provide: (props: LocaleOptions) => LocaleInstance, isRtl: Readonly<Ref<boolean, boolean>>, rtl: Ref<Record<string, boolean>, Record<string, boolean>>, rtlClasses: Ref<string, string> }, formatLocale: Readonly<Ref<any, any>>, toTimestampInput: (value: unknown) => VTimestampInput, parsedValue: ComputedRef<CalendarTimestamp>, parsedWeekdays: ComputedRef<number[]>, effectiveWeekdays: ComputedRef<number[]>, weekdaySkips: ComputedRef<number[]>, parsedStart: ComputedRef<CalendarTimestamp>, parsedEnd: ComputedRef<CalendarTimestamp>, dayFormatter: ComputedRef<CalendarFormatter>, weekdayFormatter: ComputedRef<CalendarFormatter>, getColorProps: (colors: { background?: ColorValue, text?: ColorValue }) => { class: string[], style: CSSProperties }, getRelativeClasses: (timestamp: CalendarTimestamp, outside?: boolean) => { 'v-present': boolean, 'v-past': boolean, 'v-future': boolean, 'v-outside': boolean }, getWeekNumber: (timestamp: CalendarTimestamp) => number, getStartOfWeek: (timestamp: CalendarTimestamp) => CalendarTimestamp, getEndOfWeek: (timestamp: CalendarTimestamp) => CalendarTimestamp, getFormatter: (options: Intl.DateTimeFormatOptions) => CalendarFormatter, updateTimes: () => void, scrollAreaRef: ShallowRef<HTMLElement | undefined, HTMLElement | undefined>, parsedFirstInterval: ComputedRef<number>, parsedIntervalMinutes: ComputedRef<number>, parsedIntervalCount: ComputedRef<number>, parsedIntervalHeight: ComputedRef<number>, parsedFirstTime: ComputedRef<number | false>, firstMinute: ComputedRef<number>, bodyHeight: ComputedRef<number>, days: ComputedRef<CalendarTimestamp[]>, intervals: ComputedRef<CalendarTimestamp[][]>, intervalFormatter: ComputedRef<CalendarFormatter>, showIntervalLabelDefault: (interval: CalendarTimestamp) => boolean, intervalStyleDefault: (_interval: CalendarTimestamp) => StyleValue, getIntervalAtEvent: (e: Event) => number, getTimestampAtEvent: (e: Event, day: CalendarTimestamp) => CalendarTimestamp, getSlotScope: (timestamp: CalendarTimestamp) => CalendarDayBodySlotScope, scrollToTime: (time: VTime) => boolean, minutesToPixels: (minutes: number) => number, timeToY: (time: CalendarTimestamp | VTime, targetDateOrClamp?: boolean | CalendarTimestamp) => number | false, timeDelta: (time: CalendarTimestamp | VTime, targetDate?: CalendarTimestamp | undefined) => number | false, parsedCategories: ComputedRef<CalendarCategory[]> }

export declare const VCalendarCategory: VuetifyComponent<
  VCalendarCategoryProps,
  VCalendarCategoryDefaultKeys,
  {},
  null,
  VCalendarCategoryExposed
>
export type VCalendarCategory = InstanceType<typeof VCalendarCategory>

export {}
