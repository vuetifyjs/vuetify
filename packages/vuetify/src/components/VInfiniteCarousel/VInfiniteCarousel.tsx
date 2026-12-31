// Styles
import './VInfiniteCarousel.sass'

// Components
import { VIconBtn } from '@/components/VIconBtn'

// Composables
import { makeComponentProps } from '@/composables/component'
import { makeDimensionProps, useDimension } from '@/composables/dimensions'
import { useElementIntersection } from '@/composables/intersectionObserver'
import { useRtl } from '@/composables/locale'
import { useResizeObserver } from '@/composables/resizeObserver'
import { makeTagProps } from '@/composables/tag'
import { useVirtualFocus } from '@/composables/virtualFocus'

// Utilities
import { onMounted, onScopeDispose, onUpdated, ref, shallowRef, toRef, watch } from 'vue'
import {
  convertToUnit,
  flattenFragments,
  focusableChildren,
  genericComponent,
  isBoolean,
  isString,
  PREFERS_REDUCED_MOTION,
  propsFactory,
  useRender,
} from '@/util'

// Types
import type { PropType } from 'vue'
import type { VInfiniteCarouselSlots } from './VInfiniteCarousel.types'
import type { IconValue } from '@/composables/icons'

export type { VInfiniteCarouselSlots }

const STEP_DECAY = 120
const DRAG_THRESHOLD = 4
const MAX_COPIES = 20

export const makeVInfiniteCarouselProps = propsFactory({
  direction: {
    type: String as PropType<'horizontal' | 'vertical'>,
    default: 'horizontal',
  },
  reverse: Boolean,
  paused: Boolean,
  pauseOnHover: Boolean,
  draggable: {
    type: Boolean,
    default: undefined,
  },
  wheel: Boolean,
  speed: {
    type: [Number, String],
    default: 35,
  },
  mask: [Boolean, Number, String],
  gap: [Number, String],
  shiftDistance: {
    type: [Number, String],
    default: '20%',
  },
  showArrows: {
    type: [Boolean, String] as PropType<boolean | 'hover'>,
    validator: (v: any) => isBoolean(v) || v === 'hover',
  },
  prevIcon: {
    type: [Boolean, String, Function, Object] as PropType<IconValue>,
    default: '$prev',
  },
  nextIcon: {
    type: [Boolean, String, Function, Object] as PropType<IconValue>,
    default: '$next',
  },

  ...makeComponentProps(),
  ...makeDimensionProps(),
  ...makeTagProps(),
}, 'VInfiniteCarousel')

export const VInfiniteCarousel = genericComponent<VInfiniteCarouselSlots>()({
  name: 'VInfiniteCarousel',

  props: makeVInfiniteCarouselProps(),

  setup (props, { slots }) {
    const { isRtl } = useRtl()
    const { dimensionStyles } = useDimension(props)
    const containerRef = ref<HTMLElement>()
    const trackRef = ref<HTMLElement>()
    const probeRef = ref<HTMLElement>()
    const items = shallowRef<HTMLElement[]>([])
    const copies = shallowRef(1)
    const isHovering = shallowRef(false)
    const viewportSize = shallowRef(0)
    const loopDistance = shallowRef(0)

    const isVertical = toRef(() => props.direction === 'vertical')
    const isDraggable = toRef(() => props.draggable ?? PREFERS_REDUCED_MOTION())
    const isMirrored = toRef(() => isRtl.value && !isVertical.value)
    const loopOffset = toRef(() => isMirrored.value ? loopDistance.value : -loopDistance.value)

    const speed = toRef(() => Math.max(0, Number(props.speed) || 0))
    const loopDuration = toRef(() => speed.value ? loopDistance.value / speed.value * 1000 : 1000)

    const { isIntersecting } = useElementIntersection(containerRef)

    const viewportRef = shallowRef<HTMLElement>()
    const contentRef = shallowRef<HTMLElement>()
    useResizeObserver(viewportRef, onResize)
    useResizeObserver(contentRef, onResize)

    function onResize () {
      const viewport = viewportRef.value
      const group = contentRef.value
      if (!viewport || !group) return

      const viewportStyles = getComputedStyle(viewport)
      const groupStyles = getComputedStyle(group)

      const [groupSize, outerSize, paddingStart, paddingEnd, gap] = isVertical.value
        ? [
          group.offsetHeight,
          viewport.clientHeight,
          viewportStyles.paddingTop,
          viewportStyles.paddingBottom,
          groupStyles.rowGap,
        ]
        : [
          group.offsetWidth,
          viewport.clientWidth,
          viewportStyles.paddingLeft,
          viewportStyles.paddingRight,
          groupStyles.columnGap,
        ]

      const gapSize = parseFloat(gap) || 0
      const endPadding = parseFloat(paddingEnd)

      viewportSize.value = outerSize - parseFloat(paddingStart) - endPadding
      loopDistance.value = groupSize + gapSize

      copies.value = loopDistance.value > 0
        ? Math.min(MAX_COPIES, 1 + Math.ceil((viewportSize.value + endPadding + gapSize) / loopDistance.value))
        : 1
    }

    let animation: Animation | undefined
    let dragShift: number | null = null
    let isDragging = false

    function syncAnimation () {
      cancelStep()

      const track = trackRef.value
      const previousShift = currentShift()

      animation?.cancel()
      animation = undefined

      if (!track || !loopDuration.value) return

      const end = isVertical.value
        ? `translateY(${loopOffset.value}px)`
        : `translateX(${loopOffset.value}px)`

      animation = track.animate([{ transform: 'none' }, { transform: end }], {
        duration: loopDuration.value,
        direction: props.reverse ? 'reverse' : 'normal',
        iterations: Infinity,
        easing: 'linear',
      })
      seek(previousShift)

      if (dragShift != null) animation.cancel()
      else if (isPaused()) animation.pause()
    }

    watch([isVertical, speed, () => props.reverse, loopOffset], syncAnimation, { flush: 'post' })
    watch(() => props.direction, onResize, { flush: 'post' })
    watch([() => props.paused, isIntersecting], () => {
      if (isPaused()) animation?.pause()
      else resume()
    })

    function currentShift () {
      if (dragShift != null) return dragShift
      if (!animation) return 0

      // read from the animation, props already hold the values it is about to be rebuilt with
      const { duration, direction } = animation.effect!.getTiming()
      const progress = Number(animation.currentTime ?? 0) % Number(duration) / Number(duration)

      return (direction === 'reverse' ? 1 - progress : progress) * loopDistance.value
    }

    function seek (value: number) {
      const duration = loopDuration.value
      if (!animation || !loopDistance.value) return

      const wrapped = ((value % loopDistance.value) + loopDistance.value) % loopDistance.value

      if (dragShift != null) {
        const offset = isMirrored.value ? wrapped : -wrapped
        dragShift = wrapped
        trackRef.value!.style.transform = isVertical.value ? `translateY(${offset}px)` : `translateX(${offset}px)`
        return
      }

      const progress = wrapped / loopDistance.value

      animation.currentTime = Math.min((props.reverse ? 1 - progress : progress) * duration, duration - 1)
    }

    let pendingShift = 0
    let stepFrame = 0
    let lastStepTime = 0

    function advanceStep (now: number) {
      const elapsed = now - lastStepTime
      const decayed = pendingShift * (1 - Math.exp(-elapsed / STEP_DECAY))
      const drift = isPaused() ? 0 : (props.reverse ? -1 : 1) * speed.value * elapsed / 1000

      lastStepTime = now
      pendingShift -= decayed
      seek(currentShift() + decayed + drift)

      stepFrame = Math.abs(pendingShift) > 0.5 ? requestAnimationFrame(advanceStep) : 0
      if (!stepFrame) {
        pendingShift = 0
        endStep()
      }
    }

    function cancelStep () {
      cancelAnimationFrame(stepFrame)
      stepFrame = 0
      pendingShift = 0
      endStep()
    }

    function endStep () {
      if (isDragging || dragShift == null) return

      releasePosition()
      resume()
    }

    function resolveShiftDistance () {
      const value = props.shiftDistance

      if (isString(value) && value.endsWith('%')) {
        return parseFloat(value) / 100 * viewportSize.value
      }

      return (isVertical.value ? probeRef.value?.offsetHeight : probeRef.value?.offsetWidth) ?? 0
    }

    function step (direction: 1 | -1) {
      if (!animation || !loopDistance.value) return

      shiftBy(direction * resolveShiftDistance())
    }

    function shiftBy (amount: number) {
      if (PREFERS_REDUCED_MOTION()) {
        seek(currentShift() + amount)
        return
      }

      pendingShift += amount

      if (!stepFrame) {
        if (dragShift == null) holdPosition()
        lastStepTime = performance.now()
        stepFrame = requestAnimationFrame(advanceStep)
      }
    }

    function reveal (el: HTMLElement) {
      const group = contentRef.value
      if (!group) return

      cancelStep()

      const [start, size] = isVertical.value
        ? [el.offsetTop - group.offsetTop, el.offsetHeight]
        : isMirrored.value
          ? [group.offsetLeft + group.offsetWidth - el.offsetLeft - el.offsetWidth, el.offsetWidth]
          : [el.offsetLeft - group.offsetLeft, el.offsetWidth]

      const shift = currentShift()

      if (start < shift) seek(start)
      else if (start + size > shift + viewportSize.value) seek(start + size - viewportSize.value)
    }

    const virtualFocus = useVirtualFocus(
      () => items.value.map((el, id) => ({ id, el })),
      {
        control: () => containerRef.value,
        circular: true,
        onHighlight (id) {
          const el = items.value[id as number]
          if (!el) return

          reveal(el)
          el.focus()
        },
      }
    )

    let hasFocusableItems = false

    function onKeydown (e: KeyboardEvent) {
      if (e.altKey || e.ctrlKey || e.metaKey) return

      const [previousKey, nextKey] = isVertical.value
        ? ['ArrowUp', 'ArrowDown']
        : isRtl.value
          ? ['ArrowRight', 'ArrowLeft']
          : ['ArrowLeft', 'ArrowRight']

      if (!hasFocusableItems) {
        if (e.key === previousKey) step(-1)
        else if (e.key === nextKey) step(1)
        else return
      } else if (e.key === previousKey) virtualFocus.prev()
      else if (e.key === nextKey) virtualFocus.next()
      else if (e.key === 'Home') virtualFocus.first()
      else if (e.key === 'End') virtualFocus.last()
      else return

      e.preventDefault()
    }

    function isPaused () {
      const container = containerRef.value

      return props.paused ||
        !isIntersecting.value ||
        !speed.value ||
        isDragging ||
        (props.pauseOnHover && isHovering.value) ||
        PREFERS_REDUCED_MOTION() ||
        !!container?.matches(':focus-visible') ||
        !!container?.querySelector(':focus-visible')
    }

    function onPointerenter () {
      isHovering.value = true
      if (props.pauseOnHover) animation?.pause()
    }

    function onPointerleave () {
      isHovering.value = false
      resume()
    }

    function resume () {
      if (!isPaused()) animation?.play()
    }

    let dragOrigin: { coordinate: number, shift: number } | null = null
    let hasDragged = false

    function setDragging (value: boolean) {
      isDragging = value
      containerRef.value?.classList.toggle('v-infinite-carousel--dragging', value)
    }

    function holdPosition () {
      dragShift = currentShift()
      animation?.cancel()
      seek(dragShift)
    }

    function releasePosition () {
      if (dragShift == null) return

      const shift = dragShift
      dragShift = null
      trackRef.value!.style.transform = ''
      seek(shift)
    }

    function onPointerdown (e: PointerEvent) {
      if (!isDraggable.value || e.button !== 0 || !animation) return
      if ((e.target as HTMLElement).closest('.v-infinite-carousel__controls')) return

      cancelStep()
      dragOrigin = { coordinate: isVertical.value ? e.clientY : e.clientX, shift: currentShift() }
      hasDragged = false
      animation.pause()
    }

    function onPointermove (e: PointerEvent) {
      if (!dragOrigin) return

      const delta = (isVertical.value ? e.clientY : e.clientX) - dragOrigin.coordinate

      if (!isDragging) {
        if (Math.abs(delta) < DRAG_THRESHOLD) return

        setDragging(true)
        hasDragged = true
        holdPosition()
        containerRef.value?.setPointerCapture(e.pointerId)
      }

      seek(dragOrigin.shift + (isMirrored.value ? delta : -delta))
    }

    function onPointerup () {
      dragOrigin = null
      setDragging(false)
      releasePosition()
      resume()
    }

    function onDragstart (e: DragEvent) {
      if (dragOrigin) e.preventDefault()
    }

    function onWheel (e: WheelEvent) {
      const delta = isVertical.value ? e.deltaY : e.deltaX || (e.shiftKey ? e.deltaY : 0)
      if (!props.wheel || !delta || !animation || !loopDistance.value) return

      e.preventDefault()
      shiftBy((isMirrored.value ? -delta : delta) * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? viewportSize.value : 1))
    }

    function onClickCapture (e: MouseEvent) {
      if (!hasDragged) return

      hasDragged = false
      e.preventDefault()
      e.stopPropagation()
    }

    function onFocusin (e: FocusEvent) {
      const target = e.target as HTMLElement
      const item = items.value.find(el => el.contains(target))

      // keyboard only, so clicking an item half under the fade does not jump the strip
      if (item && target.matches(':focus-visible')) reveal(item)
      if (isPaused()) animation?.pause()
    }

    function onFocusout (e: FocusEvent) {
      if (containerRef.value?.contains(e.relatedTarget as Node)) return

      virtualFocus.clear()
      resume()
    }

    function collectItems () {
      items.value = Array.from(contentRef.value?.children ?? [])
        .filter(el => !el.classList.contains('v-infinite-carousel__separator')) as HTMLElement[]

      // sticky: the tabindex set below keeps this true even if the content later loses its focusables
      hasFocusableItems = !!contentRef.value && focusableChildren(contentRef.value, false).length > 0
      if (hasFocusableItems) {
        items.value.forEach(item => {
          item.tabIndex = -1
        })
      }

      trackRef.value?.querySelectorAll<HTMLElement>('.v-infinite-carousel__group[aria-hidden]')
        .forEach(copy => focusableChildren(copy).forEach(el => {
          el.tabIndex = -1
        }))
    }

    onMounted(collectItems)
    onUpdated(collectItems)
    onScopeDispose(() => {
      animation?.cancel()
      cancelStep()
    })

    function groupChildren () {
      const children = slots.default?.() ?? []
      if (!slots.separator) return children

      return flattenFragments(children).flatMap((child, index) => [
        child,
        <div key={ `separator-${index}` } class="v-infinite-carousel__separator" aria-hidden="true">
          { slots.separator!() }
        </div>,
      ])
    }

    useRender(() => {
      const previousProps = {
        icon: isMirrored.value ? props.nextIcon : props.prevIcon,
        class: 'v-infinite-carousel__prev',
        variant: 'text' as const,
        tabindex: -1,
        'aria-hidden': true,
        onMousedown: (e: MouseEvent) => e.preventDefault(),
        onClick: () => step(-1),
      }

      const nextProps = {
        icon: isMirrored.value ? props.prevIcon : props.nextIcon,
        class: 'v-infinite-carousel__next',
        variant: 'text' as const,
        tabindex: -1,
        'aria-hidden': true,
        onMousedown: (e: MouseEvent) => e.preventDefault(),
        onClick: () => step(1),
      }

      return (
        <props.tag
          ref={ containerRef }
          class={[
            'v-infinite-carousel',
            {
              'v-infinite-carousel--vertical': isVertical.value,
              'v-infinite-carousel--mask': !!props.mask,
              'v-infinite-carousel--draggable': isDraggable.value && copies.value > 1,
              'v-infinite-carousel--show-arrows-on-hover': props.showArrows === 'hover',
            },
            props.class,
          ]}
          style={[
            {
              '--v-infinite-carousel-mask-size': convertToUnit(isBoolean(props.mask) ? undefined : props.mask),
              '--v-infinite-carousel-gap': convertToUnit(props.gap),
              '--v-infinite-carousel-shift': convertToUnit(props.shiftDistance),
            },
            dimensionStyles.value,
            props.style,
          ]}
          role="group"
          tabindex={ virtualFocus.highlightedId.value == null ? 0 : -1 }
          onFocusin={ onFocusin }
          onFocusout={ onFocusout }
          onKeydown={ onKeydown }
          onPointerenter={ onPointerenter }
          onPointerleave={ onPointerleave }
          onPointerdown={ onPointerdown }
          onPointermove={ onPointermove }
          onPointerup={ onPointerup }
          onPointercancel={ onPointerup }
          onDragstart={ onDragstart }
          onWheel={ onWheel }
          onClickCapture={ onClickCapture }
        >
          <div ref={ viewportRef } class="v-infinite-carousel__viewport">
            <div
              ref={ trackRef }
              class="v-infinite-carousel__track"
              style={{ translate: isVertical.value ? `0 ${loopOffset.value}px` : `${loopOffset.value}px` }}
            >
              <div ref={ contentRef } class="v-infinite-carousel__group">
                { groupChildren() }
              </div>

              <div class="v-infinite-carousel__group v-infinite-carousel__group--leading" aria-hidden="true">
                { groupChildren() }
              </div>

              { Array.from({ length: copies.value - 1 }, (_, index) => (
                <div key={ index } class="v-infinite-carousel__group" aria-hidden="true">
                  { groupChildren() }
                </div>
              ))}
            </div>
          </div>

          <div ref={ probeRef } class="v-infinite-carousel__probe" />

          { props.showArrows && (
            <div class="v-infinite-carousel__controls">
              { slots.prev ? slots.prev({ props: previousProps }) : <VIconBtn { ...previousProps } /> }
              { slots.next ? slots.next({ props: nextProps }) : <VIconBtn { ...nextProps } /> }
            </div>
          )}
        </props.tag>
      )
    })

    return {
      slide: (direction: 'prev' | 'next') => step(direction === 'next' ? 1 : -1),
    }
  },
})

export type VInfiniteCarousel = InstanceType<typeof VInfiniteCarousel>
