// Styles
import './VTab.sass'

// Components
import { makeVBtnProps, VBtn } from '@/components/VBtn/VBtn'

// Composables
import { useBackgroundColor, useTextColor } from '@/composables/color'
import { forwardRefs } from '@/composables/forwardRefs'

// Utilities
import { computed, ref } from 'vue'
import { VTabsSymbol } from './shared'
import { animate, genericComponent, omit, propsFactory, standardEasing, useRender } from '@/util'

// Types
import type { PropType } from 'vue'
import type { VBtnSlots } from '@/components/VBtn/VBtn'

export const makeVTabProps = propsFactory({
  fixed: Boolean,

  sliderColor: String,
  sliderVariant: {
    type: String as PropType<'primary' | 'secondary'>,
    default: 'secondary',
  },
  sliderTransition: String as PropType<'shift' | 'grow' | 'fade'>,
  sliderTransitionDuration: [String, Number],
  hideSlider: Boolean,
  inset: Boolean,

  direction: {
    type: String as PropType<'horizontal' | 'vertical'>,
    default: 'horizontal',
  },

  ...omit(makeVBtnProps({
    selectedClass: 'v-tab--selected',
    variant: 'text' as const,
  }), [
    'active',
    'block',
    'flat',
    'location',
    'position',
    'symbol',
  ]),
}, 'VTab')

export const VTab = genericComponent<VBtnSlots>()({
  name: 'VTab',

  props: makeVTabProps(),

  setup (props, { slots, attrs }) {
    const {
      textColorClasses: sliderColorClasses,
      textColorStyles: sliderColorStyles,
    } = useTextColor(() => props.sliderColor)
    const {
      backgroundColorClasses: insetColorClasses,
      backgroundColorStyles: insetColorStyles,
    } = useBackgroundColor(() => props.sliderColor)

    const rootEl = ref<VBtn>()
    const sliderEl = ref<HTMLElement>()

    const isHorizontal = computed(() => props.direction === 'horizontal')
    const isSelected = computed(() => rootEl.value?.group?.isSelected.value ?? false)

    function fade (nextEl: HTMLElement, prevEl: HTMLElement) {
      return { opacity: [0, 1] }
    }

    function grow (nextEl: HTMLElement, prevEl: HTMLElement) {
      return props.direction === 'vertical'
        ? { transform: ['scaleY(0)', 'scaleY(1)'] }
        : { transform: ['scaleX(0)', 'scaleX(1)'] }
    }

    function shift (nextEl: HTMLElement, prevEl: HTMLElement) {
      const prevBox = prevEl.getBoundingClientRect()
      const nextBox = nextEl.getBoundingClientRect()

      const xy = isHorizontal.value ? 'x' : 'y'
      const XY = isHorizontal.value ? 'X' : 'Y'
      const rightBottom = isHorizontal.value ? 'right' : 'bottom'
      const widthHeight = isHorizontal.value ? 'width' : 'height'

      const prevPos = prevBox[xy]
      const nextPos = nextBox[xy]
      const delta = prevPos > nextPos
        ? prevBox[rightBottom] - nextBox[rightBottom]
        : prevBox[xy] - nextBox[xy]
      const origin =
        Math.sign(delta) > 0 ? (isHorizontal.value ? 'right' : 'bottom')
        : Math.sign(delta) < 0 ? (isHorizontal.value ? 'left' : 'top')
        : 'center'
      const size = Math.abs(delta) + (Math.sign(delta) < 0 ? prevBox[widthHeight] : nextBox[widthHeight])
      const scale = size / Math.max(prevBox[widthHeight], nextBox[widthHeight]) || 0
      const initialScale = prevBox[widthHeight] / nextBox[widthHeight] || 0
      const sigma = 1.5

      return {
        transform: [
          `translate${XY}(${delta}px) scale${XY}(${initialScale})`,
          `translate${XY}(${delta / sigma}px) scale${XY}(${(scale - 1) / sigma + 1})`,
          'none',
        ],
        transformOrigin: Array(3).fill(origin),
      }
    }

    function updateSlider ({ value }: { value: boolean }) {
      if (value) {
        const prevEl: HTMLElement | undefined = rootEl.value?.$el.parentElement?.querySelector('.v-tab--selected .v-tab__slider')
        const nextEl = sliderEl.value

        if (!prevEl || !nextEl) return

        const color = getComputedStyle(prevEl).backgroundColor

        const keyframes = { fade, grow, shift }[props.sliderTransition ?? 'shift'] ?? shift
        const duration = Number(props.sliderTransitionDuration) ||
          ({ fade: 400, grow: 350, shift: 225 }[props.sliderTransition ?? 'shift'] ?? 225)

        animate(nextEl, {
          backgroundColor: [color, color],
          ...keyframes(nextEl, prevEl),
        }, {
          duration,
          easing: standardEasing,
        })
      }
    }

    useRender(() => {
      const btnProps = VBtn.filterProps(props)

      return (
        <VBtn
          symbol={ VTabsSymbol }
          ref={ rootEl }
          class={[
            'v-tab',
            props.sliderVariant === 'primary' && !props.inset && 'v-tab--slider-primary',
            props.class,
            isSelected.value && props.inset ? insetColorClasses.value : [],
          ]}
          style={[
            props.style,
            isSelected.value && props.inset ? insetColorStyles.value : [],
            { backgroundColor: isSelected.value && props.inset ? 'transparent !important' : undefined },
          ]}
          tabindex={ isSelected.value ? 0 : -1 }
          role="tab"
          aria-selected={ String(isSelected.value) }
          active={ false }
          { ...btnProps }
          { ...attrs }
          block={ props.fixed }
          maxWidth={ props.fixed ? 300 : undefined }
          onGroup:selected={ updateSlider }
        >
          {{
            ...slots,
            default: () => (
              <>
                { slots.default?.() ?? props.text }

                { !props.hideSlider && (
                  <span
                    ref={ sliderEl }
                    class={[
                      'v-tab__slider',
                      props.inset ? insetColorClasses.value : sliderColorClasses.value,
                    ]}
                    style={[
                      sliderColorStyles.value,
                      props.inset ? insetColorStyles.value : sliderColorClasses.value,
                    ]}
                  />
                )}
              </>
            ),
          }}
        </VBtn>
      )
    })

    return forwardRefs({}, rootEl)
  },
})

export type VTab = InstanceType<typeof VTab>
