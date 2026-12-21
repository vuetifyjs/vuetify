// Styles
import './VPullToRefresh.sass'

// Components
import { VIcon } from '@/components/VIcon'
import { VProgressCircular } from '@/components/VProgressCircular'

// Utilities
import { computed, onScopeDispose, ref, shallowRef, watch } from 'vue'
import { clamp, convertToUnit, genericComponent, getScrollParents, useRender } from '@/util'

// Types
import type { VPullToRefreshSlots } from './VPullToRefresh.types'

export type { VPullToRefreshSlots }

export const VPullToRefresh = genericComponent<VPullToRefreshSlots>()({
  name: 'VPullToRefresh',

  props: {
    disabled: Boolean,
    pullDownThreshold: {
      type: Number,
      default: 64,
    },
  },

  emits: {
    load: (options: { done: () => void }) => true,
  },

  setup (props, { slots, emit }) {
    let touchstartY = 0
    let scrollParents: HTMLElement[] = []
    let scrollParentOverflows: [HTMLElement, string, string][] = []

    const touchDiff = shallowRef(0)
    const containerRef = ref<HTMLElement>()

    const refreshing = shallowRef(false)
    const goingUp = shallowRef(false)
    const touching = shallowRef(false)

    const canRefresh = computed(() => touchDiff.value >= props.pullDownThreshold && !refreshing.value)
    const topOffset = computed(() => clamp(touchDiff.value, 0, props.pullDownThreshold))

    function onTouchstart (e: TouchEvent | MouseEvent) {
      if (refreshing.value || props.disabled) return
      touching.value = true
      scrollParents = getScrollParents(e.target as Element)
      touchstartY = 'clientY' in e ? e.clientY : e.touches[0].clientY
    }

    function onTouchmove (e: TouchEvent | MouseEvent) {
      if (refreshing.value || !touching.value || props.disabled) return

      const touchY = 'clientY' in e ? e.clientY : e.touches[0].clientY

      if (scrollParents.every(p => !p.scrollTop)) {
        touchDiff.value = touchY - touchstartY
      }
    }

    function onTouchend (e: TouchEvent | MouseEvent) {
      if (refreshing.value || props.disabled) return
      touching.value = false
      if (canRefresh.value) {
        function done () {
          if (!refreshing.value) return
          touchDiff.value = 0
          refreshing.value = false
        }
        emit('load', { done })
        refreshing.value = true
      } else {
        touchDiff.value = 0
      }
    }

    function restoreOverflow () {
      scrollParentOverflows.forEach(([p, overflowX, overflowY]) => {
        p.style.overflowX = overflowX
        p.style.overflowY = overflowY
      })
      scrollParentOverflows = []
    }

    watch(() => !!topOffset.value && !refreshing.value, stopScrolling => {
      if (stopScrolling) {
        scrollParentOverflows = scrollParents.map(p => [p, p.style.overflowX, p.style.overflowY])
        scrollParents.forEach(p => p.style.overflow = 'hidden')
      } else {
        restoreOverflow()
      }
    })

    onScopeDispose(restoreOverflow)

    watch(topOffset, (newVal, oldVal) => {
      goingUp.value = newVal < oldVal
    })

    useRender(() => {
      return (
        <div
          class={[
            'v-pull-to-refresh',
          ]}
          onTouchstart={ onTouchstart }
          onTouchmove={ onTouchmove }
          onTouchend={ onTouchend }
          onMousedown={ onTouchstart }
          onMouseup={ onTouchend }
          onMouseleave={ onTouchend }
          onMousemove={ onTouchmove }
          ref={ containerRef }
        >
          <div
            class={[
              'v-pull-to-refresh__pull-down',
              {
                'v-pull-to-refresh__pull-down--touching': touching.value,
              },
            ]}
            style={{
              top: convertToUnit(-1 * props.pullDownThreshold + topOffset.value),
              height: convertToUnit(props.pullDownThreshold),
            }}
          >
            { slots.pullDownPanel
              ? slots.pullDownPanel({
                canRefresh: canRefresh.value,
                goingUp: goingUp.value,
                refreshing: refreshing.value,
              }) : (
                <div
                  class={[
                    'v-pull-to-refresh__pull-down-default',
                  ]}
                >
                  {
                    refreshing.value ? (
                      <VProgressCircular
                        indeterminate
                        active={ false }
                      />
                    ) : (
                      <VIcon
                        icon={ canRefresh.value || goingUp.value ? '$sortAsc' : '$sortDesc' }
                      />
                    )
                  }
                </div>
              )
            }
          </div>
          <div
            class={[
              'v-pull-to-refresh__scroll-container',
              {
                'v-pull-to-refresh__scroll-container--touching': touching.value,
              },
            ]}
            style={{ top: convertToUnit(topOffset.value) }}
          >
            { slots.default?.() }
          </div>
        </div>
      )
    })
  },
})

export type VPullToRefresh = InstanceType<typeof VPullToRefresh>
