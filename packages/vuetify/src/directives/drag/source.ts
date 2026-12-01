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

const THRESHOLD = 3

let dnd: DragDropContext | null = null
let downTarget: Element | null = null
let current: { source: DragSource, preview: HTMLElement, dropped: boolean, via: DragVia } | null = null
const sources = new Map<unknown, DragSource>()

function createPreview (el: HTMLElement) {
  const rect = el.getBoundingClientRect()
  const clone = el.cloneNode(true) as HTMLElement
  clone.removeAttribute('id')
  clone.querySelectorAll('[id]').forEach(child => child.removeAttribute('id'))
  clone.setAttribute('aria-hidden', 'true')
  clone.classList.add('v-drag--dragging')
  // Inline, because the cloned element's own classes (.v-card etc.) would override a stylesheet rule
  Object.assign(clone.style, {
    position: 'fixed',
    top: `${rect.top}px`,
    left: `${rect.left}px`,
    width: `${rect.width}px`,
    height: `${rect.height}px`,
    margin: '0',
    zIndex: '2600',
    pointerEvents: 'none',
  })
  if (getComputedStyle(el).backgroundColor === 'rgba(0, 0, 0, 0)') clone.style.backgroundColor = 'rgb(var(--v-theme-surface))'
  ;(el.closest('.v-application') ?? document.body).appendChild(clone)
  return clone
}

export function suppressClick () {
  function stop (e: Event) {
    e.stopPropagation()
    e.preventDefault()
  }
  window.addEventListener('click', stop, { capture: true, once: true })
  setTimeout(() => window.removeEventListener('click', stop, { capture: true }))
}

function end (pointer: Point) {
  if (!current) return
  const { source, preview, dropped, via } = current
  current = null
  preview.remove()
  source.el().classList.remove('v-drag--source')
  document.documentElement.classList.remove('v-drag--active')
  if (via === 'pointer') suppressClick()
  source.onEnd(dropped, pointer, via)
}

function ensure () {
  if (dnd) return dnd
  effectScope(true).run(() => {
    dnd = useDragDrop({
      adapters: [new PointerAdapter({ threshold: THRESHOLD }), new KeyboardAdapter()],
      onBeforeStart: drag => {
        const source = sources.get(drag.id)
        if (!source) return false
        if (drag.via === 'pointer' && (!downTarget || !source.canStart(downTarget))) return false
        const via = drag.via === 'keyboard' ? 'keyboard' : 'pointer'
        if (source.onStart(drag.origin, via) === false) return false
        current = { source, preview: createPreview(source.el()), dropped: false, via }
        source.el().classList.add('v-drag--source')
        getSelection()?.removeAllRanges()
        document.documentElement.classList.add('v-drag--active')
        return true
      },
      onMove: drag => {
        if (!current) return
        current.preview.style.translate = `${drag.delta.x}px ${drag.delta.y}px`
        current.source.onMove(drag.current, current.via)
      },
      onDrop: drag => end(drag.current),
      onCancel: drag => end(drag.current),
    })
  })
  document.addEventListener('pointerdown', e => {
    downTarget = e.target as Element
  }, true)
  // KeyboardAdapter already cancels keyboard drags on Escape
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && current?.via === 'pointer') {
      e.preventDefault()
      e.stopPropagation()
      dnd!.cancel()
    }
  }, true)
  // Holding a touch drag must not scroll the page; only a non-passive touchmove can stop it
  document.addEventListener('touchmove', e => {
    if (current) e.preventDefault()
  }, { passive: false })
  return dnd!
}

export function registerSource (source: DragSource) {
  const context = ensure()
  const ticket = context.draggables.register({
    el: source.el,
    type: source.group() ?? '',
    value: source.data(),
    disabled: source.disabled,
  })
  sources.set(ticket.id, source)
  return () => {
    sources.delete(ticket.id)
    context.draggables.unregister(ticket.id)
  }
}

export function registerZone (zone: DropZone) {
  const context = ensure()
  const ticket = context.zones.register({
    el: zone.el,
    accept: drag => drag.type === (zone.group() ?? '') && zone.canDrop({ source: 'drag', data: drag.value }),
    onBeforeDrop: drag => drag.willAccept,
    onDrop: (drag, position) => {
      if (!current) return
      current.dropped = true
      const el = zone.el()
      const area = el.getBoundingClientRect()
      const copy = current.preview.getBoundingClientRect()
      zone.drop({ source: 'drag', data: drag.value }, {
        pointer: position.pointer,
        x: copy.left - area.left - el.clientLeft + el.scrollLeft,
        y: copy.top - area.top - el.clientTop + el.scrollTop,
      })
    },
  })
  const scope = effectScope(true)
  scope.run(() => {
    watch(() => ticket.isOver.value && ticket.willAccept.value, over => {
      zone.el().classList.toggle('v-drop--over', over)
    })
  })
  return () => {
    scope.stop()
    zone.el().classList.remove('v-drop--over')
    context.zones.unregister(ticket.id)
  }
}
