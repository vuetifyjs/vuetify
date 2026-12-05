// Styles
import './VSwipe.sass'

// Components
import { VIcon } from '@/components/VIcon'

// Composables
import { useSwipe } from './swipe'
import { computeColor } from '@/composables/color'
import { makeComponentProps } from '@/composables/component'
import { IconValue } from '@/composables/icons'
import { useRtl } from '@/composables/locale'
import { useProxiedModel } from '@/composables/proxiedModel'
import { makeRoundedProps, useRounded } from '@/composables/rounded'

// Directives
import vDrag from '@/directives/drag'

// Utilities
import { nextTick, onMounted, shallowRef, watch } from 'vue'
import { convertToUnit, genericComponent, isNullOrUndefined, propsFactory, useRender } from '@/util'

// Types
import type { PropType } from 'vue'
import type { Side, VSwipeSlots } from './VSwipe.types'
import type { DragState } from '@/directives/drag'

export type { VSwipeActionSlot, VSwipeSlots } from './VSwipe.types'

export const makeVSwipeProps = propsFactory({
  disabled: Boolean,
  dismiss: Boolean,
  endColor: String,
  endIcon: IconValue,
  modelValue: String as PropType<Side | null>,
  reveal: Number,
  startColor: String,
  startIcon: IconValue,
  threshold: {
    type: Number,
    default: 56,
  },
  triggerDelay: {
    type: Number,
    default: 0,
  },

  ...makeComponentProps(),
  ...makeRoundedProps(),
}, 'VSwipe')

export const VSwipe = genericComponent<VSwipeSlots>()({
  name: 'VSwipe',

  directives: { vDrag },

  props: makeVSwipeProps(),

  emits: {
    'update:modelValue': (side: Side | null) => true,
    swipe: (side: Side) => true,
    'swipe:start': () => true,
    'swipe:end': () => true,
  },

  setup (props, { emit, slots }) {
    const { isRtl } = useRtl()
    const model = useProxiedModel(props, 'modelValue')
    const rootEl = shallowRef<HTMLElement>()
    const height = shallowRef<number>()
    const radius = shallowRef(0)
    const { roundedClasses, roundedStyles } = useRounded(props)
    const {
      armed,
      dismissed,
      dragging,
      offset,
      side,
      nudged,
      signOf,
      start,
      move,
      end,
      reset: resetSwipe,
    } = useSwipe(props, model, {
      isRtl,
      hasActions: value => !!slots[value] || !!props[`${value}Icon`],
      width: () => rootEl.value?.offsetWidth ?? 0,
    })

    function measureRadius () {
      if (!rootEl.value) return

      const style = getComputedStyle(rootEl.value)
      const corners = [
        style.borderTopLeftRadius,
        style.borderTopRightRadius,
        style.borderBottomLeftRadius,
        style.borderBottomRightRadius,
      ]

      radius.value = corners.reduce((max, corner) => Math.max(max, parseFloat(corner) || 0), 0)
    }

    onMounted(measureRadius)
    watch(() => [props.rounded, props.tile], measureRadius, { flush: 'post' })

    async function settle () {
      await nextTick()

      const animations = rootEl.value?.getAnimations({ subtree: true })
        .filter(animation => animation.effect?.getComputedTiming().endTime !== Infinity) ?? []
      await Promise.allSettled(animations.map(animation => animation.finished))
    }

    async function commit (target: Side) {
      if (!isNullOrUndefined(props.reveal)) {
        model.value = target
        return
      }

      if (props.dismiss) {
        height.value = rootEl.value?.offsetHeight
        dismissed.value = target
        await nextTick()
        void rootEl.value?.offsetHeight // force reflow
        height.value = 0
        await settle()
      }

      emit('swipe', target)

      if (target === 'start') emit('swipe:start')
      else emit('swipe:end')
    }

    function onEnd () {
      const released = end()
      if (released) commit(released)
    }

    async function swipe (target: Side) {
      if (dragging.value || dismissed.value || nudged.value) return

      if (isNullOrUndefined(props.reveal) && !props.dismiss) {
        nudged.value = target
        await settle()
        nudged.value = null
      }

      await commit(target)
    }

    function onClickCapture (e: MouseEvent) {
      if (!model.value) return

      e.stopPropagation()
      e.preventDefault()
      model.value = null
    }

    function reset () {
      height.value = undefined
      resetSwipe()
    }

    function clipOf (layer: Side) {
      const width = side.value === layer
        ? `${Math.abs(offset.value)}px + var(--v-swipe-overlap, ${radius.value}px)`
        : '0px'
      const hidden = `calc(100% - (${width}))`

      return signOf(layer) > 0
        ? `inset(0 ${hidden} 0 0)`
        : `inset(0 0 0 ${hidden})`
    }

    useRender(() => {
      const slotProps = { armed: armed.value, offset: Math.abs(offset.value) }

      return (
        <div
          ref={ rootEl }
          class={[
            'v-swipe',
            {
              'v-swipe--armed': armed.value,
              'v-swipe--dismissed': !!dismissed.value,
              'v-swipe--dragging': dragging.value,
              [`v-swipe--${side.value}`]: !!side.value,
            },
            roundedClasses.value,
            props.class,
          ]}
          style={[
            { height: convertToUnit(height.value) },
            roundedStyles.value,
            props.style,
          ]}
        >
          { (['start', 'end'] as const).map(layer => {
            const icon = props[`${layer}Icon`]

            if (!slots[layer] && !icon) return undefined

            const color = props[`${layer}Color`]
            const textColor = computeColor({ text: color })
            const fillColor = computeColor({ background: color ?? 'primary' })

            return (
              <div
                key={ layer }
                class={ `v-swipe__${layer}` }
                style={{ clipPath: clipOf(layer) }}
                inert={ side.value !== layer }
              >
                { slots[layer]?.(slotProps) ?? (
                  <div
                    class={[
                      'v-swipe__action',
                      { 'v-swipe__action--armed': armed.value },
                      textColor.class,
                    ]}
                    style={ textColor.style }
                  >
                    <VIcon icon={ icon } />

                    <div
                      class={['v-swipe__action-fill', fillColor.class]}
                      style={ fillColor.style }
                    >
                      <VIcon icon={ icon } />
                    </div>
                  </div>
                )}
              </div>
            )
          })}

          <div
            class="v-swipe__content"
            style={{ translate: offset.value ? `${offset.value}px` : undefined }}
            onClickCapture={ onClickCapture }
            v-drag={{
              axis: 'x',
              translate: false,
              disabled: props.disabled,
              onStart: start,
              onMove: (state: DragState) => move(state.x),
              onEnd,
            }}
          >
            { slots.default?.() }
          </div>
        </div>
      )
    })

    return { reset, swipe }
  },
})

export type VSwipe = InstanceType<typeof VSwipe>
