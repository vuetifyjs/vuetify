// Composables
import { useLocale } from '@/composables/locale'

// Utilities
import { shallowRef, toValue } from 'vue'
import { clamp } from '@/util'

// Types
import type { MaybeRefOrGetter, Ref } from 'vue'

const STEP = 8

export function useDrawerResize (options: {
  enabled: MaybeRefOrGetter<boolean>
  width: Ref<number | string>
  widthPx: MaybeRefOrGetter<number>
  min: MaybeRefOrGetter<number>
  max: MaybeRefOrGetter<number>
  /** +1 when the drawer grows towards the right, -1 when it grows left */
  direction: MaybeRefOrGetter<1 | -1>
}) {
  const { t } = useLocale()
  const isResizing = shallowRef(false)

  function set (px: number) {
    options.width.value = Math.round(clamp(px, toValue(options.min), toValue(options.max)))
  }

  function onPointerdown (e: PointerEvent) {
    if (!toValue(options.enabled) || e.button !== 0) return
    e.preventDefault()
    const handle = e.currentTarget as HTMLElement
    handle.setPointerCapture(e.pointerId)
    const start = e.clientX
    const base = toValue(options.widthPx)
    isResizing.value = true

    function onMove (event: PointerEvent) {
      set(base + (event.clientX - start) * toValue(options.direction))
    }
    function onUp () {
      isResizing.value = false
      handle.removeEventListener('pointermove', onMove)
      handle.removeEventListener('pointerup', onUp)
      handle.removeEventListener('pointercancel', onUp)
    }
    handle.addEventListener('pointermove', onMove)
    handle.addEventListener('pointerup', onUp)
    handle.addEventListener('pointercancel', onUp)
  }

  function onKeydown (e: KeyboardEvent) {
    if (!toValue(options.enabled)) return
    const current = toValue(options.widthPx)
    const grow = toValue(options.direction) === 1 ? 'ArrowRight' : 'ArrowLeft'
    const shrink = toValue(options.direction) === 1 ? 'ArrowLeft' : 'ArrowRight'
    const steps: Record<string, number> = {
      [grow]: current + STEP,
      [shrink]: current - STEP,
      PageUp: current + STEP * 8,
      PageDown: current - STEP * 8,
      Home: toValue(options.min),
      End: toValue(options.max),
    }
    if (!(e.key in steps)) return
    e.preventDefault()
    set(steps[e.key])
  }

  function handleProps () {
    return {
      class: 'v-navigation-drawer__resize-handle',
      role: 'separator',
      tabindex: 0,
      'aria-orientation': 'vertical' as const,
      'aria-label': t('$vuetify.navigationDrawer.resize'),
      'aria-valuemin': Math.round(toValue(options.min)),
      'aria-valuemax': Math.round(toValue(options.max)),
      'aria-valuenow': Math.round(toValue(options.widthPx)),
      onPointerdown,
      onKeydown,
    }
  }

  return { isResizing, handleProps }
}
