// Utilities
import { effectScope, watch } from 'vue'
import { KeyboardAdapter, PointerAdapter, useDragDrop } from '@/util'

// Types
import type { DragDropContext } from '@/util'

type Point = { x: number, y: number }
type DragVia = 'pointer' | 'keyboard'

export interface DropPayload<T = unknown> {
  source: 'drag'
  data: T
}

export interface DropPosition {
  pointer: Point
  x: number
  y: number
}

export interface DragSource {
  el: () => HTMLElement
  data: () => unknown
  group: () => string | undefined
  disabled: () => boolean
  canStart: (target: Element) => boolean
  onStart: (pointer: Point, via: DragVia) => boolean | void
  onMove: (pointer: Point, via: DragVia) => void
  onEnd: (dropped: boolean, pointer: Point, via: DragVia) => void
}

export interface DropZone {
  el: () => HTMLElement
  group: () => string | undefined
  canDrop: (payload: DropPayload) => boolean
  drop: (payload: DropPayload, position: DropPosition) => void
}

type SourceDrag = { type: string, value: DragSource }

interface CurrentDrag {
  source: DragSource
  preview: HTMLElement
  via: DragVia
  dropped: boolean
}

const POINTER_THRESHOLD = 3

let context: DragDropContext<SourceDrag> | null = null
let current: CurrentDrag | null = null
let pointerdownTarget: Element | null = null

function createPreview (el: HTMLElement) {
  const rect = el.getBoundingClientRect()
  const clone = el.cloneNode(true) as HTMLElement

  clone.removeAttribute('id')
  clone.querySelectorAll('[id]').forEach(child => child.removeAttribute('id'))
  clone.setAttribute('aria-hidden', 'true')
  clone.setAttribute('data-v-dragging', '')

  // The clone leaves the source's subtree, so it carries theme, direction and inherited text color along
  for (const marker of ['theme--', 'locale--is-']) {
    const scope = el.closest(`[class*="${marker}"]`)
    const scopeClass = scope && Array.from(scope.classList).find(className => className.includes(marker))
    if (scopeClass) clone.classList.add(scopeClass)
  }

  const style = getComputedStyle(el)
  Object.assign(clone.style, {
    color: style.color,
    direction: style.direction,
    position: 'fixed',
    top: `${rect.top}px`,
    left: `${rect.left}px`,
    width: `${rect.width}px`,
    height: `${rect.height}px`,
    margin: '0',
    zIndex: '2600',
    pointerEvents: 'none',
  })

  const transparent = style.backgroundColor === 'rgba(0, 0, 0, 0)'
  if (transparent) clone.style.backgroundColor = 'rgb(var(--v-theme-surface))'

  const container = el.closest('.v-application') ?? document.body
  container.appendChild(clone)

  return clone
}

const GENERIC_CURSORS = ['auto', 'default', 'pointer', 'grab']

export function activate (target: Element | null) {
  const root = document.documentElement
  const cursor = target && getComputedStyle(target).cursor
  if (cursor && !GENERIC_CURSORS.includes(cursor)) root.style.setProperty('--v-drag-cursor', cursor)
  root.classList.add('v-drag--active')
}

export function deactivate () {
  const root = document.documentElement
  root.style.removeProperty('--v-drag-cursor')
  root.classList.remove('v-drag--active')
}

export function suppressClick () {
  function stop (e: Event) {
    e.stopPropagation()
    e.preventDefault()
  }

  window.addEventListener('click', stop, { capture: true, once: true })
  setTimeout(() => window.removeEventListener('click', stop, { capture: true }))
}

function startDrag (source: DragSource, origin: Point, via: DragVia) {
  if (source.onStart(origin, via) === false) return false

  current = {
    source,
    preview: createPreview(source.el()),
    via,
    dropped: false,
  }

  source.el().setAttribute('data-v-drag-source', '')
  getSelection()?.removeAllRanges()
  activate(via === 'pointer' ? pointerdownTarget : null)

  return true
}

function endDrag (pointer: Point) {
  if (!current) return

  const { source, preview, via, dropped } = current
  current = null

  preview.remove()
  source.el().removeAttribute('data-v-drag-source')
  deactivate()

  if (via === 'pointer') suppressClick()
  source.onEnd(dropped, pointer, via)
}

function createContext () {
  return useDragDrop<SourceDrag>({
    adapters: [
      new PointerAdapter({ threshold: POINTER_THRESHOLD }),
      new KeyboardAdapter(),
    ],
    onBeforeStart: drag => {
      const source = drag.value
      const via = drag.via === 'keyboard' ? 'keyboard' : 'pointer'

      if (via === 'pointer') {
        if (!pointerdownTarget || !source.canStart(pointerdownTarget)) return false
      }

      return startDrag(source, drag.origin, via)
    },
    onMove: drag => {
      if (!current) return

      current.preview.style.translate = `${drag.delta.x}px ${drag.delta.y}px`
      current.source.onMove(drag.current, current.via)
    },
    onDrop: drag => endDrag(drag.current),
    onCancel: drag => endDrag(drag.current),
  })
}

function listen () {
  document.addEventListener('pointerdown', e => {
    pointerdownTarget = e.target as Element
  }, true)

  // KeyboardAdapter already cancels keyboard drags on Escape
  document.addEventListener('keydown', e => {
    if (e.key !== 'Escape' || current?.via !== 'pointer') return

    e.preventDefault()
    e.stopPropagation()
    context?.cancel()
  }, true)
}

function getContext () {
  if (context) return context

  context = effectScope(true).run(createContext)!
  listen()

  return context
}

export function registerSource (source: DragSource) {
  const context = getContext()
  const ticket = context.draggables.register({
    el: source.el,
    type: source.group() ?? '',
    value: source,
    disabled: source.disabled,
  })

  function onDragstart (e: DragEvent) {
    if (source.disabled() || !pointerdownTarget || !source.canStart(pointerdownTarget)) return

    e.preventDefault()
  }

  const el = source.el()
  el.addEventListener('dragstart', onDragstart)

  return () => {
    el.removeEventListener('dragstart', onDragstart)
    context.draggables.unregister(ticket.id)
  }
}

export function registerZone (zone: DropZone) {
  const context = getContext()
  const ticket = context.zones.register({
    el: zone.el,
    accept: drag => {
      if (drag.type !== (zone.group() ?? '')) return false

      return zone.canDrop({ source: 'drag', data: drag.value.data() })
    },
    onBeforeDrop: drag => drag.willAccept,
    onDrop: (drag, position) => {
      if (!current) return

      current.dropped = true

      const el = zone.el()
      const area = el.getBoundingClientRect()
      const preview = current.preview.getBoundingClientRect()

      zone.drop({ source: 'drag', data: drag.value.data() }, {
        pointer: position.pointer,
        x: preview.left - area.left - el.clientLeft + el.scrollLeft,
        y: preview.top - area.top - el.clientTop + el.scrollTop,
      })
    },
  })

  const scope = effectScope(true)
  scope.run(() => {
    watch(() => ticket.isOver.value && ticket.willAccept.value, over => {
      zone.el().toggleAttribute('data-v-drop-over', over)
    })
  })

  return () => {
    scope.stop()
    zone.el().removeAttribute('data-v-drop-over')
    context.zones.unregister(ticket.id)
  }
}
