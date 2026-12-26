// Styles
import './VDrag.sass'

// Utilities
import { nextTick } from 'vue'
import { activate, deactivate, registerSource, suppressClick } from './source'
import { clamp, isFunction, isObject, isString } from '@/util'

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
  translate?: boolean
  data?: T
  group?: string
  onStart?: (state: DragState<T>) => boolean | void
  onMove?: (state: DragState<T>) => void
  onEnd?: (state: DragState<T>) => void
}

export interface DragDirectiveBinding extends Omit<DirectiveBinding, 'modifiers' | 'value'> {
  value?: DragDirectiveOptions | DragDirectiveOptions['onEnd'] | boolean | null
  modifiers: {
    x?: boolean
    y?: boolean
    parent?: boolean
    viewport?: boolean
    handle?: boolean
  }
}

type Limits = {
  minX: number
  maxX: number
  minY: number
  maxY: number
}

interface DragInstance {
  options: DragDirectiveOptions
  offset: Point
  handle: HTMLElement | null
  destroy: () => void
}

const DEFAULT_THRESHOLD = 3
const KEY_STEP = 8
const SHIFT_MULTIPLIER = 4
const CANCEL_SELECTOR = 'input, textarea, select, [contenteditable="true"]'
const HANDLE_SELECTOR = '[data-drag-handle]'
const NO_LIMITS: Limits = {
  minX: -Infinity,
  maxX: Infinity,
  minY: -Infinity,
  maxY: Infinity,
}
const ARROW_DIRECTIONS: Record<string, Point> = {
  ArrowLeft: { x: -1, y: 0 },
  ArrowRight: { x: 1, y: 0 },
  ArrowUp: { x: 0, y: -1 },
  ArrowDown: { x: 0, y: 1 },
}

const instances = new WeakMap<HTMLElement, DragInstance>()

function normalize (binding: DragDirectiveBinding): DragDirectiveOptions | null {
  const { value, modifiers } = binding
  if (!value && value !== undefined) return null

  let options: DragDirectiveOptions = {}
  if (isFunction(value)) options = { onEnd: value }
  else if (isObject(value)) options = { ...value }

  if (modifiers.x) options.axis ??= 'x'
  if (modifiers.y) options.axis ??= 'y'
  if (modifiers.parent) options.bounds ??= 'parent'
  if (modifiers.viewport) options.bounds ??= 'viewport'
  if (modifiers.handle) options.handle ??= HANDLE_SELECTOR

  return options
}

function isSource (options: DragDirectiveOptions) {
  return options.data !== undefined
}

function toTranslate (offset: Point) {
  return `${offset.x}px ${offset.y}px`
}

function applyOffset (el: HTMLElement, { offset, options }: DragInstance) {
  if (options.translate === false) return

  const atOrigin = offset.x === 0 && offset.y === 0
  el.style.translate = atOrigin ? '' : toTranslate(offset)
}

function findHandle (el: HTMLElement, options: DragDirectiveOptions) {
  return options.handle ? el.querySelector<HTMLElement>(options.handle) : el
}

function boundsRect (el: HTMLElement, bounds: DragDirectiveOptions['bounds']) {
  if (!bounds) return null

  if (bounds === 'viewport') {
    return {
      top: 0,
      left: 0,
      right: window.innerWidth,
      bottom: window.innerHeight,
    }
  }

  let target: Element | null = null
  if (bounds === 'parent') target = el.parentElement
  else if (isString(bounds)) target = el.closest(bounds)
  else target = bounds
  if (!target) return null

  const rect = target.getBoundingClientRect()
  const style = getComputedStyle(target)
  const left = rect.left + target.clientLeft
  const top = rect.top + target.clientTop

  return {
    left: left + parseFloat(style.paddingLeft),
    top: top + parseFloat(style.paddingTop),
    right: left + target.clientWidth - parseFloat(style.paddingRight),
    bottom: top + target.clientHeight - parseFloat(style.paddingBottom),
  }
}

function closestInside (el: HTMLElement, target: Element, selector: string) {
  const match = target.closest(selector)
  if (!match || !el.contains(match)) return null

  return match
}

function snap (value: number, step: number | undefined) {
  return step ? Math.round(value / step) * step : value
}

function gridSteps ({ grid }: DragDirectiveOptions) {
  return Array.isArray(grid) ? grid : [grid, grid]
}

function createFreeMove (el: HTMLElement, instance: DragInstance) {
  let press: {
    pointerId: number
    target: Element
    origin: Point
    startOffset: Point
    limits: Limits
    started: boolean
  } | null = null

  function state (pointer: Point, via: DragState['via']): DragState {
    return {
      el,
      data: undefined,
      x: instance.offset.x,
      y: instance.offset.y,
      pointer,
      via,
      dropped: false,
    }
  }

  function measureLimits (): Limits {
    const area = boundsRect(el, instance.options.bounds)
    if (!area) return NO_LIMITS

    const rect = el.getBoundingClientRect()
    const { x, y } = instance.offset

    return {
      minX: x + area.left - rect.left,
      maxX: x + area.right - rect.right,
      minY: y + area.top - rect.top,
      maxY: y + area.bottom - rect.bottom,
    }
  }

  function moveBy (delta: Point, from: Point, limits: Limits) {
    const { axis } = instance.options
    const [stepX, stepY] = gridSteps(instance.options)

    instance.offset = {
      x: axis === 'y' ? from.x : clamp(snap(from.x + delta.x, stepX), limits.minX, limits.maxX),
      y: axis === 'x' ? from.y : clamp(snap(from.y + delta.y, stepY), limits.minY, limits.maxY),
    }

    applyOffset(el, instance)
  }

  function finish (pointer: Point, via: DragState['via']) {
    instance.options.onEnd?.(state(pointer, via))
    if (instance.options.translate === false) {
      instance.offset = { x: 0, y: 0 }
      return
    }
    if (!instance.options.position) return

    // Wait for onEnd to write the new position back before restoring it
    nextTick(() => {
      const { position } = instance.options
      if (!position) return

      instance.offset = { ...position }
      applyOffset(el, instance)
    })
  }

  function start (target: Element) {
    getSelection()?.removeAllRanges()
    activate(target)
    el.setAttribute('data-v-dragging', '')
  }

  function stop () {
    if (press?.started) deactivate()
    press = null
    el.removeAttribute('data-v-dragging')

    document.removeEventListener('pointermove', onPointermove)
    document.removeEventListener('pointerup', onPointerup)
    document.removeEventListener('pointercancel', onPointerup)
  }

  function onPointerdown (e: PointerEvent) {
    const target = e.target as Element
    const { disabled, cancel } = instance.options
    if (disabled || !e.isPrimary || e.button !== 0) return
    if (!findHandle(el, instance.options)?.contains(target)) return
    if (closestInside(el, target, cancel ?? CANCEL_SELECTOR)) return

    press = {
      pointerId: e.pointerId,
      target,
      origin: { x: e.clientX, y: e.clientY },
      startOffset: { ...instance.offset },
      limits: measureLimits(),
      started: false,
    }

    document.addEventListener('pointermove', onPointermove)
    document.addEventListener('pointerup', onPointerup)
    document.addEventListener('pointercancel', onPointerup)
  }

  function onPointermove (e: PointerEvent) {
    if (!press || e.pointerId !== press.pointerId) return

    const pointer = { x: e.clientX, y: e.clientY }
    const delta = {
      x: pointer.x - press.origin.x,
      y: pointer.y - press.origin.y,
    }

    if (!press.started) {
      const threshold = instance.options.threshold ?? DEFAULT_THRESHOLD
      if (Math.hypot(delta.x, delta.y) < threshold) return

      if (instance.options.onStart?.(state(pointer, 'pointer')) === false) return stop()
      press.started = true
      start(press.target)
    }

    moveBy(delta, press.startOffset, press.limits)
    instance.options.onMove?.(state(pointer, 'pointer'))
  }

  function onPointerup (e: PointerEvent) {
    if (!press || e.pointerId !== press.pointerId) return

    const { started } = press
    stop()
    if (!started) return

    suppressClick()
    finish({ x: e.clientX, y: e.clientY }, 'pointer')
  }

  // Native drag of images and links fires pointercancel and ends ours
  function onDragstart (e: DragEvent) {
    if (press) e.preventDefault()
  }

  function onKeydown (e: KeyboardEvent) {
    const direction = ARROW_DIRECTIONS[e.key]
    if (!direction || instance.options.disabled) return
    if (e.target !== findHandle(el, instance.options)) return

    e.preventDefault()

    const rect = el.getBoundingClientRect()
    const pointer = { x: rect.left, y: rect.top }
    if (instance.options.onStart?.(state(pointer, 'keyboard')) === false) return

    const [stepX = KEY_STEP, stepY = KEY_STEP] = gridSteps(instance.options)
    const multiplier = e.shiftKey ? SHIFT_MULTIPLIER : 1
    const delta = {
      x: direction.x * stepX * multiplier,
      y: direction.y * stepY * multiplier,
    }

    moveBy(delta, instance.offset, measureLimits())
    instance.options.onMove?.(state(pointer, 'keyboard'))
    finish(pointer, 'keyboard')
  }

  el.addEventListener('pointerdown', onPointerdown)
  el.addEventListener('dragstart', onDragstart)
  el.addEventListener('keydown', onKeydown)

  return () => {
    stop()
    el.removeEventListener('pointerdown', onPointerdown)
    el.removeEventListener('dragstart', onDragstart)
    el.removeEventListener('keydown', onKeydown)
  }
}

function createSource (el: HTMLElement, instance: DragInstance) {
  function state (pointer: Point, via: DragState['via'], dropped = false): DragState {
    const rect = el.getBoundingClientRect()
    return {
      el,
      data: instance.options.data,
      x: rect.left,
      y: rect.top,
      pointer,
      via,
      dropped,
    }
  }

  return registerSource({
    el: () => el,
    data: () => instance.options.data,
    group: () => instance.options.group,
    disabled: () => !!instance.options.disabled,
    canStart (target) {
      const { cancel, handle } = instance.options

      if (closestInside(el, target, cancel ?? CANCEL_SELECTOR)) return false
      if (!handle) return true
      return !!closestInside(el, target, handle)
    },
    onStart: (pointer, via) => instance.options.onStart?.(state(pointer, via)),
    onMove: (pointer, via) => instance.options.onMove?.(state(pointer, via)),
    onEnd: (dropped, pointer, via) => instance.options.onEnd?.(state(pointer, via, dropped)),
  })
}

function markHandle (el: HTMLElement, instance: DragInstance) {
  const next = instance.options.disabled
    ? null
    : findHandle(el, instance.options)

  if (next === instance.handle) return

  unmarkHandle(instance)
  next?.setAttribute('data-v-drag-handle', '')
  instance.handle = next
}

function unmarkHandle (instance: DragInstance) {
  instance.handle?.removeAttribute('data-v-drag-handle')
  instance.handle = null
}

function setup (el: HTMLElement, options: DragDirectiveOptions) {
  const instance: DragInstance = {
    options,
    offset: { x: 0, y: 0, ...options.position },
    handle: null,
    destroy: () => {},
  }
  markHandle(el, instance)

  if (isSource(options)) {
    instance.destroy = createSource(el, instance)
  } else {
    applyOffset(el, instance)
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
  if (!options) return unmounted(el)

  const instance = instances.get(el)
  const modeChanged = !instance || isSource(options) !== isSource(instance.options)
  // v0 stores the group when the source registers
  const groupChanged = isSource(options) && options.group !== instance?.options.group

  if (modeChanged || groupChanged) {
    unmounted(el)
    return setup(el, options)
  }

  instance.options = options
  markHandle(el, instance)

  const { position } = options
  if (!position || el.hasAttribute('data-v-dragging')) return
  if (position.x === instance.offset.x && position.y === instance.offset.y) return

  instance.offset = { ...position }
  applyOffset(el, instance)
}

function unmounted (el: HTMLElement) {
  const instance = instances.get(el)
  if (!instance) return

  unmarkHandle(instance)
  instance.destroy()
  instances.delete(el)
}

function getSSRProps (binding: DragDirectiveBinding) {
  const options = normalize(binding)
  if (!options?.position || options.translate === false) return {}

  return { style: { translate: toTranslate(options.position) } }
}

export const Drag = {
  mounted,
  updated,
  unmounted,
  getSSRProps,
}

export default Drag
