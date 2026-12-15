// Styles
import './VDateRangePicker.sass'

// Components
import { VDateRangePickerMonths } from './VDateRangePickerMonths'
import { VBtn } from '@/components/VBtn'
import { makeVDatePickerProps, VDatePicker } from '@/components/VDatePicker/VDatePicker'
import { VSpacer } from '@/components/VGrid'
import { makeVPickerProps, VPicker } from '@/components/VPicker/VPicker'

// Composables
import { useDate } from '@/composables/date'
import { useLocale } from '@/composables/locale'
import { useProxiedModel } from '@/composables/proxiedModel'

// Utilities
import { computed, nextTick, onMounted, onScopeDispose, shallowRef, watch } from 'vue'
import { genericComponent, omit, pick, propsFactory, SUPPORTS_INTERSECTION, useRender } from '@/util'

// Types
import type { VDateRangePickerSlots } from './VDateRangePicker.types'
import type { VDatePickerControlsDefaultSlotProps } from '@/components/VDatePicker/VDatePickerControls'
import type { GenericProps } from '@/util'

export type { VDateRangePickerSlots }

const datePickerForwardedKeys = [
  'min',
  'max',
  'allowedDates',
  'allowedMonths',
  'allowedYears',

  'weekdays',
  'firstDayOfWeek',
  'firstDayOfYear',
  'weekdayFormat',
  'weeksInMonth',
  'hideWeekdays',
  'showWeek',

  'color',
  'readonly',
  'disabled',
  'prevIcon',
  'nextIcon',
  'transition',
  'reverseTransition',
  'controlHeight',
] as const

export const makeVDateRangePickerProps = propsFactory({
  header: {
    type: String,
    default: '$vuetify.datePicker.range.header',
  },
  title: {
    type: String,
    default: '$vuetify.datePicker.range.title',
  },
  independentMonths: Boolean,
  modelValue: null,
  scrollable: Boolean,

  ...omit(makeVPickerProps(), ['divided', 'hideTitle', 'landscape', 'title']),
  ...pick(makeVDatePickerProps(), datePickerForwardedKeys),
}, 'VDateRangePicker')

export const VDateRangePicker = genericComponent<new <
  T,
  TModel = T[],
> (
  props: {
    modelValue?: TModel
    'onUpdate:modelValue'?: (value: TModel) => void
  },
  slots: VDateRangePickerSlots
) => GenericProps<typeof props, typeof slots>>()({
  name: 'VDateRangePicker',

  props: makeVDateRangePickerProps(),

  emits: {
    'update:modelValue': (_value: any) => true,
  },

  setup (props, { slots }) {
    const adapter = useDate()
    const { t } = useLocale()

    const model = useProxiedModel(props, 'modelValue', [])
    const header = computed(() => {
      const dates = (model.value as unknown[])
        .map(value => adapter.date(value))
        .filter(date => adapter.isValid(date))
      const format = dates.length > 1 && !adapter.isSameYear(dates[0], dates[dates.length - 1])
        ? 'fullDate'
        : 'shortDate'

      return dates.map(date => adapter.format(date, format)).join(' – ') || t(props.header)
    })

    const today = adapter.date()
    const leftMonth = shallowRef(adapter.getMonth(today))
    const leftYear = shallowRef(adapter.getYear(today))
    const rightMonth = shallowRef(0)
    const rightYear = shallowRef(0)

    function shiftMonth (month: number, year: number, delta: number) {
      const total = month + delta + year * 12

      return {
        month: ((total % 12) + 12) % 12,
        year: Math.floor(total / 12),
      }
    }

    function syncRightFromLeft () {
      const next = shiftMonth(leftMonth.value, leftYear.value, 1)

      rightMonth.value = next.month
      rightYear.value = next.year
    }

    function syncLeftFromRight () {
      const previous = shiftMonth(rightMonth.value, rightYear.value, -1)

      leftMonth.value = previous.month
      leftYear.value = previous.year
    }

    const leftIndex = computed(() => leftYear.value * 12 + leftMonth.value)
    const rightIndex = computed(() => rightYear.value * 12 + rightMonth.value)
    const leftNextDisabled = computed(() => leftIndex.value + 1 >= rightIndex.value)
    const rightPrevDisabled = computed(() => rightIndex.value - 1 <= leftIndex.value)

    const rootRef = shallowRef<{ $el?: HTMLElement }>()
    const leftPickerRef = shallowRef<{ $el?: HTMLElement, focusDate: (iso: string) => void }>()
    const rightPickerRef = shallowRef<{ $el?: HTMLElement, focusDate: (iso: string) => void }>()
    const previewValue = shallowRef<unknown>()
    const isOpen = shallowRef(false)

    function onUpdateModel (value: unknown[]) {
      const start = adapter.date((model.value as unknown[])[0])
      if ((model.value as unknown[]).length === 1 && !isOpen.value) {
        // Children always extend a single date; a committed single day should restart on the tapped date
        const tapped = value.find(date => !adapter.isSameDay(date, start)) ?? start
        value = [adapter.startOfDay(tapped)]
      }
      isOpen.value = value.length === 1
      previewValue.value = undefined
      model.value = value
    }

    let observer: IntersectionObserver | undefined
    onMounted(() => {
      if (!SUPPORTS_INTERSECTION || !rootRef.value?.$el) return
      observer = new IntersectionObserver(([entry]) => {
        if (!entry.isIntersecting) isOpen.value = false
      })
      observer.observe(rootRef.value.$el)
    })
    onScopeDispose(() => observer?.disconnect())

    function panelContaining (iso: string) {
      if (leftPickerRef.value?.$el?.querySelector(`[data-v-date="${iso}"]`)) return leftPickerRef.value
      if (rightPickerRef.value?.$el?.querySelector(`[data-v-date="${iso}"]`)) return rightPickerRef.value

      return null
    }

    function isMonthInView (date: unknown): boolean {
      const month = adapter.getMonth(date)
      const year = adapter.getYear(date)

      return (month === leftMonth.value && year === leftYear.value) ||
        (month === rightMonth.value && year === rightYear.value)
    }

    function navigateToSelection () {
      const dates = model.value as unknown[]
      if (!dates.length) return

      const first = adapter.date(dates[0])
      const last = adapter.date(dates[dates.length - 1])

      leftMonth.value = adapter.getMonth(first)
      leftYear.value = adapter.getYear(first)

      if (!props.independentMonths) {
        syncRightFromLeft()
        return
      }

      const firstIndex = leftIndex.value
      const lastIndex = adapter.getYear(last) * 12 + adapter.getMonth(last)
      const targetRightIndex = Math.max(lastIndex, firstIndex + 1)

      rightYear.value = Math.floor(targetRightIndex / 12)
      rightMonth.value = targetRightIndex - rightYear.value * 12
    }

    syncRightFromLeft()
    navigateToSelection()

    let syncing = false

    watch([leftMonth, leftYear], () => {
      if (syncing || props.independentMonths) return

      syncing = true
      syncRightFromLeft()
      syncing = false
    })

    watch([rightMonth, rightYear], () => {
      if (syncing || props.independentMonths) return

      syncing = true
      syncLeftFromRight()
      syncing = false
    })

    // Re-pair the panels when independent-months turns OFF. Preserve the right panel if it
    // holds the range start; otherwise default to right = left + 1.
    watch(() => props.independentMonths, (value, oldValue) => {
      if (value || !oldValue) return

      const start = (model.value as unknown[])[0]

      if (start != null) {
        const startIndex = adapter.getYear(start) * 12 + adapter.getMonth(start)

        if (startIndex === rightIndex.value) {
          syncing = true
          syncLeftFromRight()
          syncing = false
          return
        }
      }

      syncing = true
      syncRightFromLeft()
      syncing = false
    })

    watch(() => props.scrollable, value => {
      previewValue.value = undefined
      if (!value) navigateToSelection()
    })

    watch(model, val => {
      if (props.scrollable) return
      const dates = val as unknown[]
      if (!dates.length) return

      const first = adapter.date(dates[0])
      const last = adapter.date(dates[dates.length - 1])
      if (isMonthInView(first) && isMonthInView(last)) return

      navigateToSelection()
    })

    function focusCell (iso: string) {
      panelContaining(iso)?.focusDate(iso)
    }

    function onBoundaryNavigate ({ direction, targetIsoDate }: {
      direction: 'up' | 'down' | 'left' | 'right'
      targetIsoDate: string
    }) {
      if (panelContaining(targetIsoDate)) {
        focusCell(targetIsoDate)
        return
      }

      // Outer boundary: shift whichever panel needs to move to bring the target into view.
      const target = adapter.date(targetIsoDate)
      const targetMonth = adapter.getMonth(target)
      const targetYear = adapter.getYear(target)
      const targetIndex = targetYear * 12 + targetMonth

      if (targetIndex < leftIndex.value) {
        const wouldCollide = props.independentMonths && rightIndex.value <= targetIndex

        leftMonth.value = targetMonth
        leftYear.value = targetYear

        if (wouldCollide) {
          const next = shiftMonth(targetMonth, targetYear, 1)
          rightMonth.value = next.month
          rightYear.value = next.year
        }
      } else if (targetIndex > rightIndex.value) {
        const wouldCollide = props.independentMonths && leftIndex.value >= targetIndex

        rightMonth.value = targetMonth
        rightYear.value = targetYear

        if (wouldCollide) {
          const previous = shiftMonth(targetMonth, targetYear, -1)
          leftMonth.value = previous.month
          leftYear.value = previous.year
        }
      } else {
        // Target sits in the independent-months gap: direction tells us which panel to move.
        const goingBack = direction === 'left' || direction === 'up'

        if (goingBack) {
          rightMonth.value = targetMonth
          rightYear.value = targetYear
        } else {
          leftMonth.value = targetMonth
          leftYear.value = targetYear
        }
      }

      nextTick(() => focusCell(targetIsoDate))
    }

    useRender(() => {
      const pickerProps = VPicker.filterProps(props)
      const datePickerProps = pick(props, datePickerForwardedKeys)

      return (
        <VPicker
          ref={ rootRef }
          { ...pickerProps }
          color={ props.scrollable ? 'transparent' : props.color }
          class={['v-date-range-picker', { 'v-date-range-picker--scrollable': props.scrollable }, props.class]}
          style={ props.style }
          title={ t(props.title) }
          hideHeader={ !props.scrollable || props.hideHeader }
          v-slots={{
            header: () => <div class="v-date-range-picker__header">{ header.value }</div>,
            default: () => props.scrollable ? (
              <VDateRangePickerMonths
                { ...VDateRangePickerMonths.filterProps(props) }
                modelValue={ model.value }
                onUpdate:modelValue={ onUpdateModel }
                previewValue={ isOpen.value ? previewValue.value : undefined }
                onUpdate:previewValue={ (value: unknown) => previewValue.value = value }
              />
            ) : (
              <>
                <VDatePicker
                  ref={ leftPickerRef }
                  { ...datePickerProps }
                  modelValue={ model.value }
                  onUpdate:modelValue={ onUpdateModel }
                  v-model:month={ leftMonth.value }
                  v-model:year={ leftYear.value }
                  class="v-date-range-picker__panel"
                  multiple="range"
                  noAutoNavigation
                  showAdjacentMonths={ false }
                  hideHeader
                  previewValue={ isOpen.value ? previewValue.value : undefined }
                  onUpdate:previewValue={ (value: unknown) => previewValue.value = value }
                  onBoundaryNavigate={ onBoundaryNavigate }
                  v-slots={{
                    controls: ({ monthYearText, prevMonth, nextMonth, disabled }: VDatePickerControlsDefaultSlotProps) => (
                      <>
                        <VBtn
                          density="comfortable"
                          disabled={ disabled.includes('prev-month') }
                          icon={ props.prevIcon }
                          variant="text"
                          onClick={ prevMonth }
                        />
                        <VSpacer />
                        <div>{ monthYearText }</div>
                        <VSpacer />
                        <VBtn
                          class={{ 'v-date-range-picker__nav-hidden': !props.independentMonths }}
                          density="comfortable"
                          disabled={ !props.independentMonths || leftNextDisabled.value || disabled.includes('next-month') }
                          icon={ props.nextIcon }
                          variant="text"
                          onClick={ nextMonth }
                        />
                      </>
                    ),
                  }}
                />

                <div class="v-date-range-picker__divider" role="separator" />

                <VDatePicker
                  ref={ rightPickerRef }
                  { ...datePickerProps }
                  modelValue={ model.value }
                  onUpdate:modelValue={ onUpdateModel }
                  v-model:month={ rightMonth.value }
                  v-model:year={ rightYear.value }
                  class="v-date-range-picker__panel"
                  multiple="range"
                  noAutoNavigation
                  showAdjacentMonths={ false }
                  hideHeader
                  previewValue={ isOpen.value ? previewValue.value : undefined }
                  onUpdate:previewValue={ (value: unknown) => previewValue.value = value }
                  onBoundaryNavigate={ onBoundaryNavigate }
                  v-slots={{
                    controls: ({ monthYearText, prevMonth, nextMonth, disabled }: VDatePickerControlsDefaultSlotProps) => (
                      <>
                        <VBtn
                          class={{ 'v-date-range-picker__nav-hidden': !props.independentMonths }}
                          density="comfortable"
                          disabled={ !props.independentMonths || rightPrevDisabled.value || disabled.includes('prev-month') }
                          icon={ props.prevIcon }
                          variant="text"
                          onClick={ prevMonth }
                        />
                        <VSpacer />
                        <div>{ monthYearText }</div>
                        <VSpacer />
                        <VBtn
                          density="comfortable"
                          disabled={ disabled.includes('next-month') }
                          icon={ props.nextIcon }
                          variant="text"
                          onClick={ nextMonth }
                        />
                      </>
                    ),
                  }}
                />
              </>
            ),
            actions: slots.footer,
          }}
        />
      )
    })

    return {}
  },
})

export type VDateRangePicker = InstanceType<typeof VDateRangePicker>
