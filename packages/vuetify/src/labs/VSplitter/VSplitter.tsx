// Styles
import './VSplitter.sass'

// Composables
import { makeComponentProps } from '@/composables/component'
import { useLocale, useRtl } from '@/composables/locale'
import { useProxiedModel } from '@/composables/proxiedModel'
import { makeTagProps } from '@/composables/tag'

// Utilities
import { computed, shallowRef, useId } from 'vue'
import { clamp, convertToUnit, genericComponent, isString, propsFactory, useRender } from '@/util'

// Types
import type { PropType } from 'vue'

export type VSplitterSlots = {
  start: never
  end: never
  handle: { props: Record<string, unknown>, isDragging: boolean }
}

type Size = number | string

export const makeVSplitterProps = propsFactory({
  modelValue: {
    type: [Number, String] as PropType<Size>,
    default: 50,
  },
  min: {
    type: [Number, String] as PropType<Size>,
    default: 0,
  },
  max: {
    type: [Number, String] as PropType<Size>,
    default: 100,
  },
  step: {
    type: Number,
    default: 1,
  },
  snap: Array as PropType<readonly Size[]>,
  orientation: {
    type: String as PropType<'horizontal' | 'vertical'>,
    default: 'horizontal',
  },
  disabled: Boolean,
  label: {
    type: String,
    default: '$vuetify.splitter.label',
  },

  ...makeComponentProps(),
  ...makeTagProps(),
}, 'VSplitter')

const SNAP_DISTANCE = 24

function isPx (value: Size) {
  return isString(value) && value.trim().endsWith('px')
}

export const VSplitter = genericComponent<VSplitterSlots>()({
  name: 'VSplitter',

  props: makeVSplitterProps(),

  emits: {
    'update:modelValue': (value: Size) => true,
  },

  setup (props, { slots }) {
    const model = useProxiedModel(props, 'modelValue')
    const { t } = useLocale()
    const { isRtl } = useRtl()
    const id = useId()
    const root = shallowRef<HTMLElement>()
    const size = shallowRef(0)
    const isDragging = shallowRef(false)
    const vertical = computed(() => props.orientation === 'vertical')

    function measure () {
      const rect = root.value?.getBoundingClientRect()
      size.value = rect ? (vertical.value ? rect.height : rect.width) : 0
      return size.value
    }

    function toPx (value: Size, total = size.value) {
      return isPx(value) ? parseFloat(value as string) : Number(value) / 100 * total
    }

    function fromPx (px: number, total = size.value) {
      return isPx(model.value) ? `${Math.round(px)}px` : Math.round(px / total * 1000) / 10
    }

    const percent = computed(() => {
      if (!isPx(model.value)) return Number(model.value)
      return size.value ? toPx(model.value) / size.value * 100 : 0
    })

    function set (px: number, total = measure()) {
      const value = clamp(px, toPx(props.min, total), toPx(props.max, total))
      model.value = fromPx(value, total)
    }

    function nearestSnap (px: number, total: number) {
      if (!props.snap?.length) return px
      let best = px
      let distance = SNAP_DISTANCE
      for (const point of props.snap) {
        const candidate = toPx(point, total)
        if (Math.abs(candidate - px) < distance) {
          distance = Math.abs(candidate - px)
          best = candidate
        }
      }
      return best
    }

    function pointerToPx (e: PointerEvent) {
      const rect = root.value!.getBoundingClientRect()
      if (vertical.value) return e.clientY - rect.top
      return isRtl.value ? rect.right - e.clientX : e.clientX - rect.left
    }

    function onPointerdown (e: PointerEvent) {
      if (props.disabled || e.button !== 0) return
      e.preventDefault()
      const handle = e.currentTarget as HTMLElement
      handle.setPointerCapture(e.pointerId)
      isDragging.value = true
      measure()

      function onMove (event: PointerEvent) {
        set(pointerToPx(event), size.value)
      }
      function onUp (event: PointerEvent) {
        handle.removeEventListener('pointermove', onMove)
        handle.removeEventListener('pointerup', onUp)
        handle.removeEventListener('pointercancel', onUp)
        isDragging.value = false
        if (event.type === 'pointerup') set(nearestSnap(pointerToPx(event), size.value), size.value)
      }
      handle.addEventListener('pointermove', onMove)
      handle.addEventListener('pointerup', onUp)
      handle.addEventListener('pointercancel', onUp)
    }

    function onKeydown (e: KeyboardEvent) {
      if (props.disabled) return
      const total = measure()
      const current = toPx(model.value, total)
      const unit = isPx(model.value) ? props.step : props.step / 100 * total
      const page = Math.max(10 * unit, unit)
      const back = vertical.value ? 'ArrowUp' : isRtl.value ? 'ArrowRight' : 'ArrowLeft'
      const forward = vertical.value ? 'ArrowDown' : isRtl.value ? 'ArrowLeft' : 'ArrowRight'
      const points = (props.snap ?? []).map(point => toPx(point, total)).sort((a, b) => a - b)

      let next: number | null = null
      if (e.key === back) next = current - unit
      else if (e.key === forward) next = current + unit
      else if (e.key === 'PageUp') next = current - page
      else if (e.key === 'PageDown') next = current + page
      else if (e.key === 'Home') next = toPx(props.min, total)
      else if (e.key === 'End') next = toPx(props.max, total)
      else if (e.key === 'Enter' && points.length) next = points.find(point => point > current + 1) ?? points[0]
      if (next == null) return
      e.preventDefault()
      set(next, total)
    }

    const startStyle = computed(() => {
      const value = isPx(model.value)
        ? convertToUnit(parseFloat(model.value as string))
        : `calc(${Number(model.value)}% - var(--v-splitter-handle-size) / 2)`
      return { flexBasis: value }
    })

    useRender(() => {
      const startPercent = Math.round(percent.value)
      const handleProps: Record<string, any> = {
        role: 'separator',
        tabindex: props.disabled ? undefined : 0,
        'aria-label': t(props.label),
        'aria-controls': `${id}-start`,
        'aria-orientation': vertical.value ? 'horizontal' : 'vertical',
        'aria-valuemin': Math.round(toPx(props.min) / (size.value || 1) * 100) || 0,
        'aria-valuemax': isPx(props.max) ? Math.round(toPx(props.max) / (size.value || 1) * 100) : Number(props.max),
        'aria-valuenow': startPercent,
        'aria-valuetext': t('$vuetify.splitter.value', startPercent, 100 - startPercent),
        'aria-disabled': props.disabled || undefined,
        onPointerdown,
        onKeydown,
      }

      return (
        <props.tag
          ref={ root }
          class={[
            'v-splitter',
            `v-splitter--${props.orientation}`,
            {
              'v-splitter--dragging': isDragging.value,
              'v-splitter--disabled': props.disabled,
            },
            props.class,
          ]}
          style={ props.style }
        >
          <div
            id={ `${id}-start` }
            class="v-splitter__pane v-splitter__pane--start"
            style={ startStyle.value }
            inert={ percent.value <= 0 || undefined }
          >
            { slots.start?.() }
          </div>

          { slots.handle?.({ props: handleProps, isDragging: isDragging.value }) ?? (
            <div class="v-splitter__handle" { ...handleProps }>
              <div class="v-splitter__handle-bar" />
            </div>
          )}

          <div
            class="v-splitter__pane v-splitter__pane--end"
            inert={ percent.value >= 100 || undefined }
          >
            { slots.end?.() }
          </div>
        </props.tag>
      )
    })

    return {}
  },
})

export type VSplitter = InstanceType<typeof VSplitter>
