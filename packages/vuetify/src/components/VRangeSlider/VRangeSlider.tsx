// Styles
import '../VSlider/VSlider.sass'

// Components
import { VIcon } from '@/components/VIcon'
import { makeVInputProps, VInput } from '@/components/VInput/VInput'
import { VLabel } from '@/components/VLabel'
import { getOffset, makeSliderProps, useSlider, useSteps } from '@/components/VSlider/slider'
import { VSliderThumb } from '@/components/VSlider/VSliderThumb'
import { VSliderTrack } from '@/components/VSlider/VSliderTrack'

// Composables
import { useTextColor } from '@/composables/color'
import { makeFocusProps, useFocus } from '@/composables/focus'
import { forwardRefs } from '@/composables/forwardRefs'
import { IconValue } from '@/composables/icons'
import { useLocale, useRtl } from '@/composables/locale'
import { useProxiedModel } from '@/composables/proxiedModel'
import { useElementSize } from '@/composables/resizeObserver'

// Utilities
import { computed, ref, toRef } from 'vue'
import { convertToUnit, filterInputAttrs, genericComponent, omit, propsFactory, useRender } from '@/util'

// Types
import type { PropType, WritableComputedRef } from 'vue'
import type { VSliderSlots } from '../VSlider/VSlider'

export const makeVRangeSliderProps = propsFactory({
  ...makeFocusProps(),
  ...omit(makeVInputProps(), ['hideSpinButtons']),
  ...makeSliderProps(),

  appendInnerIcon: IconValue,
  prependInnerIcon: IconValue,
  strict: Boolean,
  startThumbAriaLabel: {
    type: String,
    default: '$vuetify.rangeSlider.ariaLabel.start',
  },
  endThumbAriaLabel: {
    type: String,
    default: '$vuetify.rangeSlider.ariaLabel.end',
  },
  modelValue: {
    type: Array as PropType<readonly (string | number)[]>,
    default: () => ([0, 0]),
  },
}, 'VRangeSlider')

export const VRangeSlider = genericComponent<VSliderSlots>()({
  name: 'VRangeSlider',

  inheritAttrs: false,

  props: makeVRangeSliderProps(),

  emits: {
    'update:focused': (value: boolean) => true,
    'update:modelValue': (value: [number, number]) => true,
    end: (value: [number, number]) => true,
    start: (value: [number, number]) => true,
  },

  setup (props, { slots, emit, attrs }) {
    const startThumbRef = ref<VSliderThumb>()
    const stopThumbRef = ref<VSliderThumb>()
    const containerRef = ref<HTMLElement>()
    const prependInnerRef = ref<HTMLElement>()
    const appendInnerRef = ref<HTMLElement>()
    const inputRef = ref<VInput>()
    const { rtlClasses } = useRtl()
    const { t } = useLocale()

    function getActiveThumb (e: MouseEvent | TouchEvent) {
      if (!startThumbRef.value || !stopThumbRef.value) return

      const startOffset = getOffset(e, startThumbRef.value.$el, props.direction)
      const stopOffset = getOffset(e, stopThumbRef.value.$el, props.direction)

      const a = Math.abs(startOffset)
      const b = Math.abs(stopOffset)

      return (a < b || (a === b && startOffset < 0)) ? startThumbRef.value.$el : stopThumbRef.value.$el
    }

    const steps = useSteps(props)

    const model = useProxiedModel(
      props,
      'modelValue',
      undefined,
      arr => {
        if (!arr?.length) return [0, 0]

        return arr.map(value => steps.roundValue(value))
      },
    ) as WritableComputedRef<[number, number]> & { readonly externalValue: number[] }

    const {
      activeThumbRef,
      hasLabels,
      max,
      min,
      mousePressed,
      onSliderMousedown,
      onSliderTouchstart,
      position,
      trackContainerRef,
      trackSize,
      disabled,
      readonly,
      isReversed,
      trackFillColor,
      vertical,
      getThumbState,
    } = useSlider({
      props,
      steps,
      onSliderStart: () => {
        if (disabled.value || readonly.value) {
          activeThumbRef.value?.blur()
          return
        }
        emit('start', model.value)
      },
      onSliderEnd: ({ value }) => {
        if (disabled.value || readonly.value) {
          activeThumbRef.value?.blur()
        } else {
          const newValue: [number, number] =
            activeThumbRef.value === startThumbRef.value?.$el
              ? [value, model.value[1]]
              : [model.value[0], value]

          if (!props.strict && newValue[0] < newValue[1]) {
            model.value = newValue
          }
        }

        emit('end', model.value)
      },
      onSliderMove: ({ value }) => {
        const [start, stop] = model.value

        if (disabled.value || readonly.value) {
          activeThumbRef.value?.blur()
          return
        }

        if (!props.strict && start === stop && start !== min.value) {
          activeThumbRef.value =
            value > start ? stopThumbRef.value?.$el : startThumbRef.value?.$el
          activeThumbRef.value?.focus()
        }

        if (activeThumbRef.value === startThumbRef.value?.$el) {
          model.value = [Math.min(value, stop), stop]
        } else {
          model.value = [start, Math.max(start, value)]
        }
      },
      getActiveThumb,
    })

    const { isFocused, focus, blur } = useFocus(props)
    const trackStart = computed(() => position(model.value[0]))
    const trackStop = computed(() => position(model.value[1]))
    const visualStart = toRef(() => isReversed.value ? 100 - trackStop.value : trackStart.value)
    const visualStop = toRef(() => isReversed.value ? 100 - trackStart.value : trackStop.value)

    const isPill = toRef(() => props.variant === 'pill')
    const hasPrependInner = toRef(() => isPill.value && !!(props.prependInnerIcon || slots['prepend-inner']))
    const hasAppendInner = toRef(() => isPill.value && !!(props.appendInnerIcon || slots['append-inner']))
    const hasInner = toRef(() => hasPrependInner.value || hasAppendInner.value)

    const containerSize = useElementSize(toRef(() => hasInner.value ? containerRef.value : undefined))
    const prependInnerSize = useElementSize(prependInnerRef)
    const appendInnerSize = useElementSize(appendInnerRef)

    function getLength (size: ReturnType<typeof useElementSize>) {
      return (vertical.value ? size.height : size.width).value
    }

    const containerLength = toRef(() => getLength(containerSize))
    const isPrependFlipped = toRef(() => visualStart.value / 100 * containerLength.value < getLength(prependInnerSize))
    const isAppendFlipped = toRef(() => (100 - visualStop.value) / 100 * containerLength.value < getLength(appendInnerSize))
    const isFlippedOverflow = toRef(() => {
      const flippedLength =
        (isPrependFlipped.value ? getLength(prependInnerSize) : 0) +
        (isAppendFlipped.value ? getLength(appendInnerSize) : 0)

      return (visualStop.value - visualStart.value) / 100 * containerLength.value < flippedLength
    })

    const { textColorClasses: innerIconColorClasses, textColorStyles: innerIconColorStyles } = useTextColor(trackFillColor)

    function innerIcon (side: 'prepend' | 'append') {
      const isPrepend = side === 'prepend'
      const isFlipped = isPrepend ? isPrependFlipped.value : isAppendFlipped.value

      return (
        <div
          key={ `${side}-inner` }
          ref={ isPrepend ? prependInnerRef : appendInnerRef }
          class={[
            'v-slider__inner-icon',
            `v-slider__inner-icon--${side}`,
            {
              'v-slider__inner-icon--flipped': isFlipped,
              'v-slider__inner-icon--filled': isFlipped,
              'v-slider__inner-icon--hidden': isFlipped && isFlippedOverflow.value,
            },
            innerIconColorClasses.value,
          ]}
          style={[
            innerIconColorStyles.value,
            { '--v-slider-inner-icon-position': convertToUnit(isPrepend ? visualStart.value : visualStop.value, '%') },
          ]}
        >
          { slots[`${side}-inner`]?.() ?? <VIcon icon={ isPrepend ? props.prependInnerIcon : props.appendInnerIcon } /> }
        </div>
      )
    }

    useRender(() => {
      const inputProps = VInput.filterProps(props)
      const [rootAttrs, inputAttrs] = filterInputAttrs(attrs)
      const hasPrepend = !!(props.label || slots.label || slots.prepend)
      const hasLabelElement = !!props.label && !slots.label && !inputAttrs['aria-label']

      const thumbAttrs = omit(inputAttrs, ['aria-label', 'aria-labelledby'])

      return (
        <VInput
          class={[
            'v-slider',
            'v-range-slider',
            {
              'v-slider--has-labels': !!slots['tick-label'] || hasLabels.value,
              'v-slider--focused': isFocused.value,
              'v-slider--pressed': mousePressed.value,
              'v-slider--disabled': disabled.value,
              [`v-slider--variant-${props.variant}`]: props.variant !== 'default',
              [`v-slider--size-${props.size}`]: isPill.value,
              'v-slider--has-prepend-inner': hasPrependInner.value,
              'v-slider--has-append-inner': hasAppendInner.value,
            },
            rtlClasses.value,
            props.class,
          ]}
          style={ props.style }
          ref={ inputRef }
          { ...inputProps }
          { ...rootAttrs }
          focused={ isFocused.value }
        >
          {{
            ...slots,
            prepend: hasPrepend ? slotProps => (
              <>
                { slots.label?.(slotProps) ?? (
                  props.label
                    ? (
                      <VLabel
                        id={ `${slotProps.id.value}_label` }
                        class="v-slider__label"
                        text={ props.label }
                      />
                    ) : undefined
                )}

                { slots.prepend?.(slotProps) }
              </>
            ) : undefined,
            default: ({ id, messagesId }) => (
              <div
                ref={ containerRef }
                class="v-slider__container"
                style={{
                  '--v-slider-track-size': convertToUnit(trackSize.value),
                  '--v-slider-thumb-gap': convertToUnit(props.thumbGap),
                }}
                role="group"
                aria-label={ inputAttrs['aria-label'] as string | undefined }
                aria-labelledby={ (inputAttrs['aria-labelledby'] as string | undefined) ?? (hasLabelElement ? `${id.value}_label` : undefined) }
                onMousedown={ !readonly.value ? onSliderMousedown : undefined }
                onTouchstartPassive={ !readonly.value ? onSliderTouchstart : undefined }
              >
                <input
                  id={ `${id.value}_start` }
                  name={ props.name || id.value }
                  disabled={ disabled.value }
                  readonly={ readonly.value }
                  tabindex="-1"
                  value={ model.value[0] }
                />

                <input
                  id={ `${id.value}_stop` }
                  name={ props.name || id.value }
                  disabled={ disabled.value }
                  readonly={ readonly.value }
                  tabindex="-1"
                  value={ model.value[1] }
                />

                <VSliderTrack
                  ref={ trackContainerRef }
                  start={ trackStart.value }
                  stop={ trackStop.value }
                  startThumb={ getThumbState(activeThumbRef.value === startThumbRef.value?.$el) }
                  stopThumb={ getThumbState(activeThumbRef.value === stopThumbRef.value?.$el) }
                >
                  {{ 'tick-label': slots['tick-label'] }}
                </VSliderTrack>

                { hasPrependInner.value && innerIcon('prepend') }
                { hasAppendInner.value && innerIcon('append') }

                <VSliderThumb
                  ref={ startThumbRef }
                  aria-describedby={ messagesId.value }
                  focused={ isFocused && activeThumbRef.value === startThumbRef.value?.$el }
                  modelValue={ model.value[0] }
                  onUpdate:modelValue={ v => (model.value = [v, model.value[1]]) }
                  onFocus={ (e: FocusEvent) => {
                    focus()
                    activeThumbRef.value = startThumbRef.value?.$el

                    // Make sure second thumb is focused if
                    // the thumbs are on top of each other
                    // and they are both at minimum value
                    // but only if focused from outside.
                    if (
                      max.value !== min.value &&
                      model.value[0] === model.value[1] &&
                      model.value[1] === min.value &&
                      e.relatedTarget !== stopThumbRef.value?.$el
                    ) {
                      startThumbRef.value?.$el.blur()
                      stopThumbRef.value?.$el.focus()
                    }
                  }}
                  onBlur={ () => {
                    blur()
                    activeThumbRef.value = undefined
                  }}
                  min={ min.value }
                  max={ model.value[1] }
                  position={ trackStart.value }
                  ripple={ props.ripple }
                  { ...thumbAttrs }
                  aria-label={ t(props.startThumbAriaLabel) }
                >
                  {{ 'thumb-label': slots['thumb-label'] }}
                </VSliderThumb>

                <VSliderThumb
                  ref={ stopThumbRef }
                  aria-describedby={ messagesId.value }
                  focused={ isFocused && activeThumbRef.value === stopThumbRef.value?.$el }
                  modelValue={ model.value[1] }
                  onUpdate:modelValue={ v => (model.value = [model.value[0], v]) }
                  onFocus={ (e: FocusEvent) => {
                    focus()
                    activeThumbRef.value = stopThumbRef.value?.$el

                    // Make sure first thumb is focused if
                    // the thumbs are on top of each other
                    // and they are both at maximum value
                    // but only if focused from outside.
                    if (
                      max.value !== min.value &&
                      model.value[0] === model.value[1] &&
                      model.value[0] === max.value &&
                      e.relatedTarget !== startThumbRef.value?.$el
                    ) {
                      stopThumbRef.value?.$el.blur()
                      startThumbRef.value?.$el.focus()
                    }
                  }}
                  onBlur={ () => {
                    blur()
                    activeThumbRef.value = undefined
                  }}
                  min={ model.value[0] }
                  max={ max.value }
                  position={ trackStop.value }
                  ripple={ props.ripple }
                  { ...thumbAttrs }
                  aria-label={ t(props.endThumbAriaLabel) }
                >
                  {{ 'thumb-label': slots['thumb-label'] }}
                </VSliderThumb>
              </div>
            ),
          }}
        </VInput>
      )
    })

    return forwardRefs({
      focus: () => startThumbRef.value?.$el.focus(),
    }, inputRef)
  },
})

export type VRangeSlider = InstanceType<typeof VRangeSlider>
