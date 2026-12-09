// Composables
import { createAutoscroll, snapshot } from './autoscroll'
import { setLanding } from './motion'
import { createPreview, showIndicator } from './overlay'

// Utilities
import { effectScope, shallowRef } from 'vue'
import { DragDropAdapter, useDragDrop } from '@/util'

// Types
import type { IndicatorState, Preview } from './overlay'
import type { SortableTarget } from './tree'
import type { DragDropAdapterContext, DragDropContext } from '@/util'

export interface SortableAim {
  target: SortableTarget | null
  accepted: boolean
  indicator: IndicatorState | null
  /** where a placeholder goes; set for accepted and no-op `between` targets */
  place?: SortableTarget | null
}

export interface SortableSession {
  source: SortableContainer
  keys: ReadonlySet<unknown>
  items: readonly unknown[]
  via: 'pointer' | 'keyboard'
  origin: { x: number, y: number }
  point: { x: number, y: number }
  /** From the pointer to the grabbed row's center, targets resolve from the row, not from where it was grabbed */
  offset: { x: number, y: number }
  over: string | null
  aim: SortableAim | null
  /** Set while auto-scroll is moving the content */
  scrolling: { dx: number, dy: number } | null
  size: { width: number, height: number }
  radius: string
}

export type SortableDropPayload<T = unknown> =
  | { source: 'drag', data: T }
  | { source: 'sortable', items: T[], from: { group: string | undefined } }

export interface SortableContainer {
  id: string
  /** `drag` sources (v-drag with data) only reach v-drop zones */
  kind?: 'drag'
  el: () => HTMLElement | null
  group: () => string | undefined
  canStart: (row: HTMLElement, target: Element) => boolean
  grab: (index: number) => { keys: Set<unknown>, items: unknown[] } | null
  aim: (session: SortableSession) => SortableAim | null
  commit: (session: SortableSession, aim: SortableAim) => void
  /** Removes moved items after a cross-container drop was approved */
  remove: (keys: ReadonlySet<unknown>, move: unknown) => void
  step?: (session: SortableSession, key: string) => SortableAim | null
}

export interface SortableZone {
  id: string
  el: () => HTMLElement | null
  group: () => string | undefined
  canDrop: (payload: SortableDropPayload) => boolean
  drop: (payload: SortableDropPayload, point: { x: number, y: number }) => unknown
}

export interface SortablePending {
  source: string
  target: string
  keys: ReadonlySet<unknown>
  items: readonly unknown[]
  placement: { parent: unknown, before: unknown, after: unknown }
}

const THRESHOLD = 4
const TOUCH_TOLERANCE = 8
const LONG_PRESS = 400

const containers = new Map<string, SortableContainer>()
const zones = new Map<string, SortableZone>()

export const session = shallowRef<SortableSession | null>(null)
export const pending = shallowRef<readonly SortablePending[]>([])

let dnd: DragDropContext | null = null
let emitMove: ((point: { x: number, y: number }) => void) | null = null
let preview: Preview | null = null
let restore: (() => void) | null = null
let releasing = false
const autoscroll = createAutoscroll(() => session.value && emitMove?.(session.value.point))

function accepts (id: string) {
  const current = session.value
  if (!current) return false
  if (current.source.id === id) return true
  if (current.source.kind === 'drag' && containers.has(id)) return false
  const group = (containers.get(id) ?? zones.get(id))?.group()
  return group != null && group === current.source.group()
}

function suppressClick () {
  function stop (e: Event) {
    e.stopPropagation()
    e.preventDefault()
  }
  window.addEventListener('click', stop, { capture: true, once: true })
  setTimeout(() => window.removeEventListener('click', stop, { capture: true }))
}

class SortableAdapter extends DragDropAdapter {
  setup (context: DragDropAdapterContext) {
    emitMove = context.emit.move

    let press: {
      ticket: ReturnType<typeof context.draggables.values>[number]
      container: SortableContainer
      row: HTMLElement
      origin: { x: number, y: number }
      pointerId: number
      touch: boolean
      timer: number
      started: boolean
    } | null = null

    const end = () => {
      if (press) clearTimeout(press.timer)
      press = null
    }

    const start = () => {
      if (!press) return
      clearTimeout(press.timer)
      press.started = begin(press.container, press.row, press.origin, 'pointer')
      if (press.started) getSelection()?.removeAllRanges()
      if (press.started) context.emit.start(press.ticket, press.origin, 'pointer')
      else press = null
    }

    const onPointerdown = (e: PointerEvent) => {
      if (session.value?.via === 'keyboard') return finish(true)
      if (press || session.value || !e.isPrimary || e.button !== 0) return
      const target = e.target as Element
      const row = target.closest<HTMLElement>('[data-sortable-index]')
      const ticket = row && this.locate(row, context)
      const container = ticket && containers.get(ticket.value as string)
      if (!row || !ticket || !container || !container.canStart(row, target)) return

      const touch = e.pointerType === 'touch' && !target.closest('[data-sortable-handle]')
      press = {
        ticket,
        container,
        row,
        origin: { x: e.clientX, y: e.clientY },
        pointerId: e.pointerId,
        touch,
        timer: touch ? window.setTimeout(start, LONG_PRESS) : -1,
        started: false,
      }
    }

    const onPointermove = (e: PointerEvent) => {
      if (!press || e.pointerId !== press.pointerId) return
      const point = { x: e.clientX, y: e.clientY }
      if (!press.started) {
        const distance = Math.hypot(point.x - press.origin.x, point.y - press.origin.y)
        if (press.touch) {
          if (distance > TOUCH_TOLERANCE) end()
          return
        }
        if (distance < THRESHOLD) return
        start()
        if (!press) return
      }
      context.emit.move(point)
    }

    const onPointerup = (e: PointerEvent) => {
      if (!press || e.pointerId !== press.pointerId) return
      const started = press.started
      end()
      if (started) {
        suppressClick()
        releasing = true
        context.emit.drop()
        releasing = false
      }
    }

    const onPointercancel = (e: PointerEvent) => {
      if (!press || e.pointerId !== press.pointerId) return
      const started = press.started
      end()
      if (started) context.emit.cancel()
    }

    // Holding a touch drag must not scroll the page; only a non-passive touchmove can stop it
    const onTouchmove = (e: TouchEvent) => {
      if (press?.started) e.preventDefault()
    }

    const onContextmenu = (e: Event) => {
      if (press) e.preventDefault()
    }

    const onKeydown = (e: KeyboardEvent) => {
      const current = session.value
      if (!current) return
      if (current.via === 'pointer') {
        if (e.key === 'Escape') {
          e.preventDefault()
          e.stopPropagation()
          end()
          context.emit.cancel()
        }
        return
      }
      keyboard(e)
    }

    const listeners = [
      ['pointerdown', onPointerdown],
      ['pointermove', onPointermove],
      ['pointerup', onPointerup],
      ['pointercancel', onPointercancel],
      ['contextmenu', onContextmenu],
      ['keydown', onKeydown],
    ] as const
    for (const [name, fn] of listeners) document.addEventListener(name, fn as EventListener, true)
    document.addEventListener('touchmove', onTouchmove, { passive: false })

    this.cleanup = () => {
      for (const [name, fn] of listeners) document.removeEventListener(name, fn as EventListener, true)
      document.removeEventListener('touchmove', onTouchmove)
    }
  }
}

function update (point: { x: number, y: number }, over: string | null) {
  const current = session.value
  if (!current) return
  // Over empty space the last target holds, so a release there still commits it. Over a sortable that
  // refuses the drag (another group) it doesn't: dropping onto the wrong list must not land in the previous one.
  // A refusing ancestor of the held target (kanban board around its card lists) counts as empty space
  const under = over == null ? document.elementFromPoint(point.x, point.y)?.closest('[data-sortable-container]') : null
  const held = current.over ? (containers.get(current.over) ?? zones.get(current.over))?.el() : null
  const refused = !!under && !(held && under.contains(held))
  if (over == null && current.aim && !refused) {
    session.value = { ...current, point }
    preview?.move(point)
    if (current.via === 'pointer') autoscroll.update(point, current.source.el())
    return
  }
  const next: SortableSession = { ...current, point, over, aim: null, scrolling: autoscroll.direction() }

  const container = over ? containers.get(over) : undefined
  const zone = over ? zones.get(over) : undefined
  if (container) {
    next.aim = container.aim(next)
  } else if (zone) {
    const el = zone.el()
    const rect = el?.getBoundingClientRect()
    const accepted = zone.canDrop(payload(next))
    next.aim = {
      target: null,
      accepted,
      indicator: rect ? { kind: 'box', rect, accepted } : null,
    }
  }
  session.value = { ...next }

  const near = current.source.el()
  if (near) showIndicator(near, next.aim?.indicator ?? null)
  preview?.move(point)
  if (current.via === 'pointer') autoscroll.update(point, (container ?? zone)?.el() ?? near)
}

function payload (current: SortableSession): SortableDropPayload {
  if (current.source.kind === 'drag') return { source: 'drag', data: current.items[0] }
  return { source: 'sortable', items: [...current.items], from: { group: current.source.group() } }
}

function finish (cancelled: boolean) {
  if (session.value) setLanding(session.value.keys, preview?.rect() ?? null)
  preview?.destroy()
  preview = null
  showIndicator(document.body, null)
  autoscroll.stop()
  document.documentElement.classList.remove('v-sortable--active')
  session.value = null
  if (cancelled) restore?.()
  restore = null
}

function begin (container: SortableContainer, row: HTMLElement, origin: { x: number, y: number }, via: 'pointer' | 'keyboard') {
  const grabbed = container.grab(Number(row.dataset.sortableIndex))
  const el = container.el()
  if (!grabbed || !el) return false

  restore = snapshot(el)
  setLanding(grabbed.keys, null)
  const rect = row.getBoundingClientRect()
  const only = row.childElementCount === 1 ? row.firstElementChild! : null
  const radius = getComputedStyle(row).borderRadius
  session.value = {
    source: container,
    keys: grabbed.keys,
    items: grabbed.items,
    via,
    origin,
    point: origin,
    offset: { x: rect.left + rect.width / 2 - origin.x, y: rect.top + rect.height / 2 - origin.y },
    over: container.id,
    aim: null,
    scrolling: null,
    size: { width: rect.width, height: rect.height },
    radius: parseFloat(radius) || !only ? radius : getComputedStyle(only).borderRadius,
  }
  if (via === 'pointer') {
    preview = createPreview(row, origin, grabbed.items.length)
    document.documentElement.classList.add('v-sortable--active')
  }
  return true
}

function drop () {
  const current = session.value
  if (!current) return
  const aim = current.aim
  const zone = current.over ? zones.get(current.over) : undefined
  const container = current.over ? containers.get(current.over) : undefined
  finish(!aim?.accepted || (!aim.target && !zone))
  if (!aim?.accepted) return
  if (zone) {
    const result = zone.drop(payload(current), current.point)
    Promise.resolve(result).then(remove => {
      if (remove === true) current.source.remove(current.keys, null)
    })
  } else if (container && aim.target) {
    container.commit(current, aim)
  }
}

function ensure () {
  if (dnd) return dnd
  effectScope(true).run(() => {
    dnd = useDragDrop({
      adapters: [new SortableAdapter()],
      onMove: drag => update(drag.current, drag.over as string | null),
      // A release over no zone arrives as a cancel, it still commits the target held from before
      onCancel: () => releasing ? drop() : finish(true),
    })
  })
  return dnd!
}

function keyboard (e: KeyboardEvent) {
  const current = session.value!
  if (e.key === 'Tab') return finish(true)
  if (e.key === 'Escape' || e.key === ' ' || e.key === 'Enter') {
    e.preventDefault()
    e.stopPropagation()
    if (e.key === 'Escape') finish(true)
    else drop()
    return
  }
  const aim = current.source.step?.(current, e.key)
  if (!aim) return
  e.preventDefault()
  e.stopPropagation()
  session.value = { ...current, aim }
  const el = current.source.el()
  if (el) showIndicator(el, aim.indicator)
}

export function grabWithKeyboard (container: SortableContainer, row: HTMLElement) {
  ensure()
  if (session.value) return false
  const rect = row.getBoundingClientRect()
  return begin(container, row, { x: rect.left, y: rect.top }, 'keyboard')
}

export function cancelSession () {
  if (session.value?.via === 'pointer') dnd?.cancel()
  else if (session.value) finish(true)
}

export function registerContainer (container: SortableContainer) {
  const context = ensure()
  containers.set(container.id, container)
  const draggable = context.draggables.register({
    id: container.id,
    el: container.el,
    type: 'sortable',
    value: container.id,
  })
  const zone = context.zones.register({
    id: container.id,
    el: container.el,
    disabled: () => !accepts(container.id),
    onDrop: () => drop(),
  })
  return () => {
    containers.delete(container.id)
    draggable.unregister()
    zone.unregister()
  }
}

export function registerZone (zone: SortableZone) {
  const context = ensure()
  zones.set(zone.id, zone)
  const ticket = context.zones.register({
    id: zone.id,
    el: zone.el,
    disabled: () => !accepts(zone.id),
    onDrop: () => drop(),
  })
  return () => {
    zones.delete(zone.id)
    ticket.unregister()
  }
}

export function addPending (entry: SortablePending) {
  pending.value = [...pending.value, entry]
  return () => {
    pending.value = pending.value.filter(other => other !== entry)
  }
}

export function getContainer (id: string) {
  return containers.get(id)
}
