// Styles
import './VDrag.sass'

// Utilities
import { nextTick } from 'vue'
import { registerSource, suppressClick } from './source'
import { isFunction, isString } from '@/util'

// Types
import type { DirectiveBinding } from 'vue'

type Point = { x: number, y: number }

export interface DragState<T = unknown> {
  el: HTMLElement
  data: T | undefined
  x: number
  y: number
  pointer: Point
  via: 'pointer' | 'keyboard'
  dropped: boolean
}

export interface DragDirectiveOptions<T = unknown> {
  disabled?: boolean
  handle?: string
  cancel?: string
  threshold?: number
  position?: Point
  axis?: 'x' | 'y'
  bounds?: 'parent' | 'viewport' | string | Element
  grid?: number | [number, number]
  data?: T
  group?: string
  onStart?: (state: DragState<T>) => boolean | void
  onMove?: (state: DragState<T>) => void
  onEnd?: (state: DragState<T>) => void
}

export interface DragDirectiveBinding extends Omit<DirectiveBinding, 'modifiers' | 'value'> {
  value?: DragDirectiveOptions | DragDirectiveOptions['onEnd'] | false | null
  modifiers: {
    x?: boolean
    y?: boolean
    parent?: boolean
    viewport?: boolean
    handle?: boolean
  }
}

const THRESHOLD = 3
const KEY_STEP = 8
const CANCEL = 'input, textarea, select, [contenteditable="true"]'

interface DragInstance {
  options: DragDirectiveOptions
  offset: Point
  handle: HTMLElement | null
  destroy: () => void
}

const instances = new WeakMap<HTMLElement, DragInstance>()

function normalize (binding: DragDirectiveBinding): DragDirectiveOptions | null {
  const value = binding.value
  if (value === false) return null
  const options: DragDirectiveOptions = isFunction(value) ? { onEnd: value } : { ...value }
  const { modifiers } = binding
  if (modifiers.x) options.axis ??= 'x'
  if (modifiers.y) options.axis ??= 'y'
  if (modifiers.parent) options.bounds ??= 'parent'
  if (modifiers.viewport) options.bounds ??= 'viewport'
  if (modifiers.handle) options.handle ??= '[data-drag-handle]'
  return options
}

function apply (el: HTMLElement, offset: Point) {
  el.style.translate = offset.x || offset.y ? `${offset.x}px ${offset.y}px` : ''
}

function boundsRect (el: HTMLElement, bounds: DragDirectiveOptions['bounds']) {
  if (!bounds) return null
  if (bounds === 'viewport') return { top: 0, left: 0, right: window.innerWidth, bottom: window.innerHeight }
  const target = bounds === 'parent' ? el.parentElement : isString(bounds) ? el.closest(bounds) : bounds
  return target?.getBoundingClientRect() ?? null
}

function snap (value: number, step: number | undefined) {
  return step ? Math.round(value / step) * step : value
}

function gridSteps ({ grid }: DragDirectiveOptions) {
  return Array.isArray(grid) ? grid : [grid, grid]
}

function createFreeMove (el: HTMLElement, instance: DragInstance) {
  let press: {
    id: number
    x: number
    y: number
    started: boolean
    base: Point
    limit: ReturnType<typeof limits>
  } | null = null

  function handleEl () {
    const { handle } = instance.options
    return handle ? el.querySelector<HTMLElement>(handle) : el
  }

  function state (pointer: Point, via: DragState['via']): DragState {
    return { el, data: undefined, x: instance.offset.x, y: instance.offset.y, pointer, via, dropped: false }
  }

  function limits () {
    const rect = el.getBoundingClientRect()
    const area = boundsRect(el, instance.options.bounds)
    if (!area) return { minX: -Infinity, maxX: Infinity, minY: -Infinity, maxY: Infinity }
    const { x, y } = instance.offset
    return {
      minX: x + area.left - rect.left,
      maxX: x + area.right - rect.right,
      minY: y + area.top - rect.top,
      maxY: y + area.bottom - rect.bottom,
    }
  }

  function place (dx: number, dy: number, base: Point, limit: ReturnType<typeof limits>) {
    const { axis } = instance.options
    const [stepX, stepY] = gridSteps(instance.options)
    const x = axis === 'y' ? base.x : snap(base.x + dx, stepX)
    const y = axis === 'x' ? base.y : snap(base.y + dy, stepY)
    instance.offset = {
      x: Math.min(Math.max(x, limit.minX), limit.maxX),
      y: Math.min(Math.max(y, limit.minY), limit.maxY),
    }
    apply(el, instance.offset)
  }

  function finish (pointer: Point, via: DragState['via']) {
    instance.options.onEnd?.(state(pointer, via))
    const position = instance.options.position
    if (position) {
      nextTick(() => {
        instance.offset = { ...instance.options.position! }
        apply(el, instance.offset)
      })
    }
  }

  function onPointerdown (e: PointerEvent) {
    const target = e.target as Element
    const handle = handleEl()
    if (instance.options.disabled || !e.isPrimary || e.button !== 0 || !handle?.contains(target)) return
    if (target.closest(instance.options.cancel ?? CANCEL)) return
    press = { id: e.pointerId, x: e.clientX, y: e.clientY, started: false, base: { ...instance.offset }, limit: limits() }
    document.addEventListener('pointermove', onPointermove)
    document.addEventListener('pointerup', onPointerup)
    document.addEventListener('pointercancel', onPointerup)
  }

  function onPointermove (e: PointerEvent) {
    if (!press || e.pointerId !== press.id) return
    const dx = e.clientX - press.x
    const dy = e.clientY - press.y
    const pointer = { x: e.clientX, y: e.clientY }
    if (!press.started) {
      if (Math.hypot(dx, dy) < (instance.options.threshold ?? THRESHOLD)) return
      if (instance.options.onStart?.(state(pointer, 'pointer')) === false) return stop()
      press.started = true
      getSelection()?.removeAllRanges()
      document.documentElement.classList.add('v-drag--active')
      el.classList.add('v-drag--dragging')
    }
    place(dx, dy, press.base, press.limit)
    instance.options.onMove?.(state(pointer, 'pointer'))
  }

  function onPointerup (e: PointerEvent) {
    if (!press || e.pointerId !== press.id) return
    const started = press.started
    stop()
    if (!started) return
    suppressClick()
    finish({ x: e.clientX, y: e.clientY }, 'pointer')
  }

  function stop () {
    press = null
    el.classList.remove('v-drag--dragging')
    document.removeEventListener('pointermove', onPointermove)
    document.removeEventListener('pointerup', onPointerup)
    document.removeEventListener('pointercancel', onPointerup)
    document.documentElement.classList.remove('v-drag--active')
  }

  function onKeydown (e: KeyboardEvent) {
    if (instance.options.disabled || e.target !== handleEl()) return
    const [stepX = KEY_STEP, stepY = KEY_STEP] = gridSteps(instance.options)
    const scale = e.shiftKey ? 4 : 1
    const steps: Record<string, [number, number]> = {
      ArrowLeft: [-stepX, 0],
      ArrowRight: [stepX, 0],
      ArrowUp: [0, -stepY],
      ArrowDown: [0, stepY],
    }
    const step = steps[e.key]
    if (!step) return
    e.preventDefault()
    const rect = el.getBoundingClientRect()
    const pointer = { x: rect.left, y: rect.top }
    if (instance.options.onStart?.(state(pointer, 'keyboard')) === false) return
    place(step[0] * scale, step[1] * scale, { ...instance.offset }, limits())
    finish(pointer, 'keyboard')
  }

  el.addEventListener('pointerdown', onPointerdown)
  el.addEventListener('keydown', onKeydown)
  return () => {
    stop()
    el.removeEventListener('pointerdown', onPointerdown)
    el.removeEventListener('keydown', onKeydown)
  }
}

function createSource (el: HTMLElement, instance: DragInstance) {
  function state (pointer: Point, via: DragState['via'], dropped = false): DragState {
    const rect = el.getBoundingClientRect()
    return { el, data: instance.options.data, x: rect.left, y: rect.top, pointer, via, dropped }
  }

  return registerSource({
    el: () => el,
    data: () => instance.options.data,
    group: () => instance.options.group,
    disabled: () => !!instance.options.disabled,
    canStart (target) {
      if (target.closest(instance.options.cancel ?? CANCEL)) return false
      const { handle } = instance.options
      return !handle || !!target.closest(handle)
    },
    onStart: (pointer, via) => instance.options.onStart?.(state(pointer, via)),
    onMove: (pointer, via) => instance.options.onMove?.(state(pointer, via)),
    onEnd: (dropped, pointer, via) => instance.options.onEnd?.(state(pointer, via, dropped)),
  })
}

function syncHandle (el: HTMLElement, instance: DragInstance | undefined, active = true) {
  if (!instance) return
  const { handle, disabled } = instance.options
  const next = active && !disabled ? (handle ? el.querySelector<HTMLElement>(handle) : el) : null
  if (next === instance.handle) return
  instance.handle?.classList.remove('v-drag__handle')
  next?.classList.add('v-drag__handle')
  instance.handle = next
}

function setup (el: HTMLElement, options: DragDirectiveOptions) {
  const instance: DragInstance = { options, offset: { ...options.position ?? { x: 0, y: 0 } }, handle: null, destroy: () => {} }
  syncHandle(el, instance)
  if (options.data !== undefined) instance.destroy = createSource(el, instance)
  else {
    apply(el, instance.offset)
    instance.destroy = createFreeMove(el, instance)
  }
  instances.set(el, instance)
}

function mounted (el: HTMLElement, binding: DragDirectiveBinding) {
  const options = normalize(binding)
  if (options) setup(el, options)
}

function updated (el: HTMLElement, binding: DragDirectiveBinding) {
  const options = normalize(binding)
  const instance = instances.get(el)
  if (!options) return unmounted(el)
  const isSource = options.data !== undefined
  const sourceChanged = isSource && (options.data !== instance?.options.data || options.group !== instance?.options.group)
  if (!instance || isSource !== (instance.options.data !== undefined) || sourceChanged) {
    unmounted(el)
    return setup(el, options)
  }
  const moved = options.position && (options.position.x !== instance.offset.x || options.position.y !== instance.offset.y)
  instance.options = options
  syncHandle(el, instance)
  if (moved && !el.classList.contains('v-drag--dragging')) {
    instance.offset = { ...options.position! }
    apply(el, instance.offset)
  }
}

function unmounted (el: HTMLElement) {
  const instance = instances.get(el)
  syncHandle(el, instance, false)
  instance?.destroy()
  instances.delete(el)
}

function getSSRProps (binding: DragDirectiveBinding) {
  const position = normalize(binding)?.position
  return position ? { style: { translate: `${position.x}px ${position.y}px` } } : {}
}

export const Drag = {
  mounted,
  updated,
  unmounted,
  getSSRProps,
}

export default Drag
