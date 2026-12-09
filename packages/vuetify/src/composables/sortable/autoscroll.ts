// Utilities
import { getScrollParents } from '@/util'
import { PREFERS_REDUCED_MOTION } from '@/util/globals'

const DWELL = 300
const MAX_SPEED = 20

interface Edge {
  el: HTMLElement | Window
  dx: number
  dy: number
}

function band (size: number) {
  return Math.min(48, size * 0.2)
}

function speed (depth: number, size: number) {
  return Math.ceil(MAX_SPEED * Math.min(1, depth / size))
}

/** Speed for an edge band inside `rect`, zero when the point is outside it */
function edge (point: { x: number, y: number }, rect: { top: number, left: number, bottom: number, right: number }) {
  if (point.x < rect.left || point.x > rect.right || point.y < rect.top || point.y > rect.bottom) return null
  const by = band(rect.bottom - rect.top)
  const bx = band(rect.right - rect.left)
  const dy = point.y < rect.top + by
    ? -speed(rect.top + by - point.y, by)
    : point.y > rect.bottom - by ? speed(point.y - (rect.bottom - by), by) : 0
  const dx = point.x < rect.left + bx
    ? -speed(rect.left + bx - point.x, bx)
    : point.x > rect.right - bx ? speed(point.x - (rect.right - bx), bx) : 0
  return dx || dy ? { dx, dy } : null
}

function canScroll (el: HTMLElement | Window, dx: number, dy: number) {
  if (el instanceof Window) {
    const root = document.scrollingElement!
    return (dy < 0 && root.scrollTop > 0) ||
      (dy > 0 && root.scrollTop + window.innerHeight < root.scrollHeight) ||
      (dx < 0 && root.scrollLeft > 0) ||
      (dx > 0 && root.scrollLeft + window.innerWidth < root.scrollWidth)
  }
  return (dy < 0 && el.scrollTop > 0) ||
    (dy > 0 && el.scrollTop + el.clientHeight < el.scrollHeight) ||
    (dx < 0 && el.scrollLeft > 0) ||
    (dx > 0 && el.scrollLeft + el.clientWidth < el.scrollWidth)
}

/**
 * Scrolls the innermost scroller whose edge band holds the pointer. The band
 * sits inside each scroller, so moving the pointer out of the list stops it.
 * The window only scrolls while the pointer is over `container` on the cross axis.
 */
export function find (point: { x: number, y: number }, container: Element): Edge | null {
  for (const el of getScrollParents(container)) {
    const found = edge(point, el.getBoundingClientRect())
    if (found && canScroll(el, found.dx, found.dy)) return { el, ...found }
  }
  const rect = container.getBoundingClientRect()
  const viewport = { top: 0, left: 0, bottom: window.innerHeight, right: window.innerWidth }
  const found = edge(point, viewport)
  if (!found) return null
  const dy = point.x >= rect.left && point.x <= rect.right ? found.dy : 0
  const dx = point.y >= rect.top && point.y <= rect.bottom ? found.dx : 0
  return (dx || dy) && canScroll(window, dx, dy) ? { el: window, dx, dy } : null
}

export function createAutoscroll (onScroll: () => void) {
  let frame = -1
  let since = 0
  let point: { x: number, y: number } | null = null
  let container: Element | null = null
  let direction: { dx: number, dy: number } | null = null

  function tick (time: number) {
    frame = requestAnimationFrame(tick)
    const found = point && container ? find(point, container) : null
    if (!found) {
      since = 0
      direction = null
      return
    }
    if (!since) since = time
    if (time - since < DWELL) return
    direction = { dx: found.dx, dy: found.dy }
    found.el.scrollBy(found.dx, found.dy)
    onScroll()
  }

  return {
    update (next: { x: number, y: number }, over: Element | null) {
      point = next
      container = over
      if (frame < 0) frame = requestAnimationFrame(tick)
    },
    stop () {
      cancelAnimationFrame(frame)
      frame = -1
      since = 0
      point = container = direction = null
    },
    direction: () => direction,
  }
}

export function snapshot (container: Element) {
  const root = document.scrollingElement!
  const scrollers: (HTMLElement)[] = [...getScrollParents(container), root as HTMLElement]
  const positions = scrollers.map(el => [el, el.scrollTop, el.scrollLeft] as const)
  return function restore () {
    for (const [el, top, left] of positions) {
      if (el.scrollTop === top && el.scrollLeft === left) continue
      el.scrollTo({ top, left, behavior: PREFERS_REDUCED_MOTION() ? 'instant' : 'smooth' })
    }
  }
}
