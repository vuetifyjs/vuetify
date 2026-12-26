// Styles
import './VColorPickerCanvas.sass'

// Composables
import { makeComponentProps } from '@/composables/component'
import { useLocale } from '@/composables/locale'
import { useResizeObserver } from '@/composables/resizeObserver'

// Utilities
import { computed, nextTick, onMounted, ref, shallowRef, toRef, watch } from 'vue'
import { clamp, convertToUnit, defineComponent, getEventCoordinates, keyValues, propsFactory, useRender } from '@/util'
import { getTargetBox } from '@/util/box'

// Types
import type { PropType } from 'vue'
import type { HSV } from '@/util'
import type { Box } from '@/util/box'

export const makeVColorPickerCanvasProps = propsFactory({
  color: {
    type: Object as PropType<HSV | null>,
  },
  disabled: Boolean,
  readonly: Boolean,
  dotSize: {
    type: [Number, String],
    default: 10,
  },
  height: {
    type: [Number, String],
    default: 150,
  },
  width: {
    type: [Number, String],
    default: 300,
  },

  ...makeComponentProps(),
}, 'VColorPickerCanvas')

export const VColorPickerCanvas = defineComponent({
  name: 'VColorPickerCanvas',

  props: makeVColorPickerCanvasProps(),

  emits: {
    'update:color': (color: HSV) => true,
    'update:position': (hue: any) => true,
  },

  setup (props, { emit }) {
    const { t } = useLocale()

    const isInteracting = shallowRef(false)
    const canvasRef = ref<HTMLCanvasElement | null>()
    const canvasWidth = shallowRef(parseFloat(props.width))
    const canvasHeight = shallowRef(parseFloat(props.height))

    const _dotPosition = ref({ x: 0, y: 0 })
    const isInteractive = toRef(() => !props.disabled && !props.readonly)

    const dotPosition = computed({
      get: () => _dotPosition.value,
      set (val) {
        if (!canvasRef.value) return

        const { x, y } = val
        _dotPosition.value = val

        emit('update:color', {
          h: props.color?.h ?? 0,
          s: clamp(x, 0, canvasWidth.value) / canvasWidth.value,
          v: 1 - clamp(y, 0, canvasHeight.value) / canvasHeight.value,
          a: props.color?.a ?? 1,
        })
      },
    })

    const dotStyles = computed(() => {
      const { x, y } = dotPosition.value
      const radius = parseInt(props.dotSize, 10) / 2

      return {
        width: convertToUnit(props.dotSize),
        height: convertToUnit(props.dotSize),
        transform: `translate(${convertToUnit(x - radius)}, ${convertToUnit(y - radius)})`,
      }
    })

    const el = shallowRef<HTMLElement>()
    useResizeObserver(el, entries => {
      if (!el.value?.offsetParent) return

      const { width, height } = entries[0].contentRect

      canvasWidth.value = Math.round(width)
      canvasHeight.value = Math.round(height)
    })

    function updateDotPosition (x: number, y: number, rect: Box) {
      const { left, top, width, height } = rect
      dotPosition.value = {
        x: clamp(x - left, 0, width),
        y: clamp(y - top, 0, height),
      }
    }

    function handleMouseDown (e: MouseEvent | TouchEvent) {
      if (e.type === 'mousedown') {
        // Prevent text selection while dragging
        e.preventDefault()
      }

      if (!isInteractive.value) return

      handleMouseMove(e)

      window.addEventListener('mousemove', handleMouseMove)
      window.addEventListener('mouseup', handleMouseUp)
      window.addEventListener('touchmove', handleMouseMove)
      window.addEventListener('touchend', handleMouseUp)
    }

    function handleMouseMove (e: MouseEvent | TouchEvent) {
      if (!isInteractive.value || !canvasRef.value) return

      isInteracting.value = true

      const coords = getEventCoordinates(e)
      const point = getTargetBox([coords.clientX, coords.clientY])

      updateDotPosition(point.x, point.y, getTargetBox(canvasRef.value))
    }

    function handleMouseUp () {
      window.removeEventListener('mousemove', handleMouseMove)
      window.removeEventListener('mouseup', handleMouseUp)
      window.removeEventListener('touchmove', handleMouseMove)
      window.removeEventListener('touchend', handleMouseUp)
    }

    function onKeydown (e: KeyboardEvent) {
      if (!isInteractive.value || e.altKey || e.metaKey) return

      const { left, right, up, down, pageup, pagedown, home, end } = keyValues
      const { x, y } = dotPosition.value
      const step = e.shiftKey || e.ctrlKey ? 0.1 : 0.01

      const target = {
        [left]: { x: x - step * canvasWidth.value, y },
        [right]: { x: x + step * canvasWidth.value, y },
        [up]: { x, y: y - step * canvasHeight.value },
        [down]: { x, y: y + step * canvasHeight.value },
        [pageup]: { x, y: y - 0.1 * canvasHeight.value },
        [pagedown]: { x, y: y + 0.1 * canvasHeight.value },
        [home]: { x: x - 0.1 * canvasWidth.value, y },
        [end]: { x: x + 0.1 * canvasWidth.value, y },
      }[e.key]
      if (!target) return

      e.preventDefault()

      isInteracting.value = true
      dotPosition.value = {
        x: clamp(target.x, 0, canvasWidth.value),
        y: clamp(target.y, 0, canvasHeight.value),
      }
      // the watcher does not run when the color rounds to the current value
      nextTick(() => isInteracting.value = false)
    }

    function updateCanvas () {
      if (!canvasRef.value) return

      const canvas = canvasRef.value
      const ctx = canvas.getContext('2d')

      if (!ctx) return

      const saturationGradient = ctx.createLinearGradient(0, 0, canvas.width, 0)
      saturationGradient.addColorStop(0, 'hsla(0, 0%, 100%, 1)') // white
      saturationGradient.addColorStop(1, `hsla(${props.color?.h ?? 0}, 100%, 50%, 1)`)
      ctx.fillStyle = saturationGradient
      ctx.fillRect(0, 0, canvas.width, canvas.height)

      const valueGradient = ctx.createLinearGradient(0, 0, 0, canvas.height)
      valueGradient.addColorStop(0, 'hsla(0, 0%, 0%, 0)') // transparent
      valueGradient.addColorStop(1, 'hsla(0, 0%, 0%, 1)') // black
      ctx.fillStyle = valueGradient
      ctx.fillRect(0, 0, canvas.width, canvas.height)
    }

    watch(() => props.color?.h, updateCanvas, { immediate: true })
    watch(() => [canvasWidth.value, canvasHeight.value], (newVal, oldVal) => {
      updateCanvas()
      _dotPosition.value = {
        x: dotPosition.value.x * newVal[0] / oldVal[0],
        y: dotPosition.value.y * newVal[1] / oldVal[1],
      }
    }, { flush: 'post' })

    watch(() => props.color, () => {
      if (isInteracting.value) {
        isInteracting.value = false
        return
      }

      _dotPosition.value = props.color ? {
        x: props.color.s * canvasWidth.value,
        y: (1 - props.color.v) * canvasHeight.value,
      } : { x: 0, y: 0 }
    }, { deep: true, immediate: true })

    onMounted(() => updateCanvas())

    const saturation = toRef(() => Math.round(dotPosition.value.x / canvasWidth.value * 100))
    const brightness = toRef(() => Math.round(100 - dotPosition.value.y / canvasHeight.value * 100))

    const saturationLabel = toRef(() => t('$vuetify.colorPicker.ariaLabel.canvasSaturation'))
    const brightnessLabel = toRef(() => t('$vuetify.colorPicker.ariaLabel.canvasBrightness'))

    useRender(() => (
      <div
        ref={ el }
        role="slider"
        tabindex={ props.disabled ? -1 : 0 }
        aria-label={ `${saturationLabel.value}, ${brightnessLabel.value}` }
        aria-roledescription={ t('$vuetify.colorPicker.ariaLabel.canvasRole') }
        aria-valuemin={ 0 }
        aria-valuemax={ 100 }
        aria-valuenow={ saturation.value }
        aria-valuetext={ props.color
          ? `${saturationLabel.value} ${saturation.value}%, ${brightnessLabel.value} ${brightness.value}%`
          : undefined }
        aria-disabled={ props.disabled || undefined }
        aria-readonly={ props.readonly || undefined }
        class={[
          'v-color-picker-canvas',
          props.class,
        ]}
        style={ props.style }
        onKeydown={ onKeydown }
        onMousedown={ handleMouseDown }
        onTouchstartPassive={ handleMouseDown }
      >
        <canvas
          ref={ canvasRef }
          width={ canvasWidth.value }
          height={ canvasHeight.value }
        />
        { props.color && (
          <div
            class={[
              'v-color-picker-canvas__dot',
              {
                'v-color-picker-canvas__dot--disabled': props.disabled,
              },
            ]}
            style={ dotStyles.value }
          />
        )}
      </div>
    ))

    return {}
  },
})

export type VColorPickerCanvas = InstanceType<typeof VColorPickerCanvas>
