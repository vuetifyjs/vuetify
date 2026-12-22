// Utilities
import { effectScope, onScopeDispose, shallowRef, watchEffect } from 'vue'
import { requestNewFrame } from './requestNewFrame'
import { convertToUnit, getScrollParents, hasScrollbar, IN_BROWSER, isFunction, propsFactory } from '@/util'

// Types
import type { EffectScope, PropType, ShallowRef } from 'vue'
import type {
  ScrollStrategyData,
  ScrollStrategyFunction,
  ScrollStrategyProps as StrategyProps,
} from '@/components/VOverlay/scrollStrategies.types'

export type { ScrollStrategyData, ScrollStrategyFunction, StrategyProps }

const scrollStrategies = {
  none: null,
  close: closeScrollStrategy,
  block: blockScrollStrategy,
  reposition: repositionScrollStrategy,
}

export const makeScrollStrategyProps = propsFactory({
  scrollStrategy: {
    type: [String, Function] as PropType<StrategyProps['scrollStrategy']>,
    default: 'block',
    validator: (val: any) => isFunction(val) || val in scrollStrategies,
  },
}, 'VOverlay-scroll-strategies')

export function useScrollStrategies (
  props: StrategyProps,
  data: ScrollStrategyData
) {
  const isScrollBlocked = shallowRef(false)

  if (!IN_BROWSER) return { isScrollBlocked }

  let scope: EffectScope | undefined
  watchEffect(async () => {
    scope?.stop()

    if (!(data.isActive.value && data.root.value && props.scrollStrategy)) return

    scope = effectScope()
    await new Promise(resolve => setTimeout(resolve))
    scope.active && scope.run(() => {
      if (isFunction(props.scrollStrategy)) {
        props.scrollStrategy(data, props, scope!)
      } else {
        scrollStrategies[props.scrollStrategy]?.(data, props, scope!, isScrollBlocked)
      }
    })
  })

  onScopeDispose(() => {
    scope?.stop()
  })

  return { isScrollBlocked }
}

function closeScrollStrategy (data: ScrollStrategyData) {
  function onScroll (e: Event) {
    data.isActive.value = false
  }

  bindScroll(getTargetEl(data.target.value, data.contentEl.value), onScroll)
}

// Number of open overlays blocking each element
const blockedElements = new WeakMap<Element, number>()

function blockScrollStrategy (
  data: ScrollStrategyData,
  props: StrategyProps,
  scope: EffectScope,
  isScrollBlocked: ShallowRef<boolean>
) {
  const offsetParent = data.root.value?.offsetParent
  const stopAt = props.contained ? offsetParent : undefined
  const target = getTargetEl(data.target.value, data.contentEl.value)
  // hasScrollbar is false for elements that are already blocked
  const isScrollParent = (el?: Element | null) => hasScrollbar(el) || blockedElements.has(el!)
  const scrollElements = [...new Set([
    ...getScrollParents(target, stopAt, isScrollParent),
    ...getScrollParents(data.contentEl.value, stopAt, isScrollParent),
  ])].filter(el => blockedElements.has(el) || !el.classList.contains('v-overlay-scroll-blocked'))
  const scrollbarWidth = window.innerWidth - document.documentElement.offsetWidth

  isScrollBlocked.value = isScrollParent(offsetParent || document.documentElement)

  scrollElements.forEach(el => {
    blockedElements.set(el, (blockedElements.get(el) ?? 0) + 1)
    if (el.classList.contains('v-overlay-scroll-blocked')) return

    el.style.setProperty('--v-body-scroll-x', convertToUnit(-el.scrollLeft))
    el.style.setProperty('--v-body-scroll-y', convertToUnit(-el.scrollTop))

    if (el !== document.documentElement || getComputedStyle(el).overflowY !== 'scroll') {
      el.style.setProperty('--v-scrollbar-offset', convertToUnit(scrollbarWidth))
    }

    el.classList.add('v-overlay-scroll-blocked')
  })

  onScopeDispose(() => {
    scrollElements.forEach(el => {
      const count = blockedElements.get(el)! - 1
      if (count) {
        blockedElements.set(el, count)
        return
      }
      blockedElements.delete(el)

      const x = parseFloat(el.style.getPropertyValue('--v-body-scroll-x'))
      const y = parseFloat(el.style.getPropertyValue('--v-body-scroll-y'))

      const scrollBehavior = el.style.scrollBehavior

      el.style.scrollBehavior = 'auto'
      el.style.removeProperty('--v-body-scroll-x')
      el.style.removeProperty('--v-body-scroll-y')
      el.style.removeProperty('--v-scrollbar-offset')
      el.classList.remove('v-overlay-scroll-blocked')

      el.scrollLeft = -x
      el.scrollTop = -y

      el.style.scrollBehavior = scrollBehavior
    })
    // When closing, the offset has to stay until the leave transition ends
    if (data.isActive.value) isScrollBlocked.value = false
  })
}

function repositionScrollStrategy (data: ScrollStrategyData, props: StrategyProps, scope: EffectScope) {
  let slow = false
  let raf = -1
  let ric = -1

  function update (e: Event) {
    requestNewFrame(() => {
      const start = performance.now()
      data.updateLocation.value?.(e)
      const time = performance.now() - start
      slow = time / (1000 / 60) > 2
    })
  }

  ric = (typeof requestIdleCallback === 'undefined' ? (cb: Function) => cb() : requestIdleCallback)(() => {
    scope.run(() => {
      bindScroll(getTargetEl(data.target.value, data.contentEl.value), e => {
        if (slow) {
          // If the position calculation is slow,
          // defer updates until scrolling is finished.
          // Browsers usually fire one scroll event per frame so
          // we just wait until we've got two frames without an event
          cancelAnimationFrame(raf)
          raf = requestAnimationFrame(() => {
            raf = requestAnimationFrame(() => {
              update(e)
            })
          })
        } else {
          update(e)
        }
      })
    })
  })

  onScopeDispose(() => {
    typeof cancelIdleCallback !== 'undefined' && cancelIdleCallback(ric)
    cancelAnimationFrame(raf)
  })
}

function getTargetEl (
  target: HTMLElement | [x: number, y: number] | undefined,
  contentEl: HTMLElement | undefined,
) {
  return Array.isArray(target)
    ? document.elementsFromPoint(...target).find(el => !contentEl?.contains(el))
    : target ?? contentEl
}

function bindScroll (el: Element | undefined, onScroll: (e: Event) => void) {
  const scrollElements = [document, ...getScrollParents(el)]
  scrollElements.forEach(el => {
    el.addEventListener('scroll', onScroll, { passive: true })
  })

  onScopeDispose(() => {
    scrollElements.forEach(el => {
      el.removeEventListener('scroll', onScroll)
    })
  })
}
