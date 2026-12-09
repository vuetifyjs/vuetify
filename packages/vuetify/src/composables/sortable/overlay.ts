// Utilities
import { clamp, getScrollParents } from '@/util'

function host (from: Element) {
  const root = from.closest('.v-application') ?? document.body
  const theme = [...(from.closest('[class*="v-theme--"]')?.classList ?? [])].find(name => name.startsWith('v-theme--'))
  return { root, theme }
}

// A row outside its table loses column widths and the table's cell styles
function wrapRow (source: HTMLTableRowElement, clone: HTMLElement) {
  const cells = clone.children as HTMLCollectionOf<HTMLElement>
  for (let i = 0; i < source.cells.length; i++) {
    const width = `${source.cells[i].getBoundingClientRect().width}px`
    Object.assign(cells[i].style, { width, minWidth: width, maxWidth: width, boxSizing: 'border-box' })
  }
  const table = document.createElement('table')
  table.style.tableLayout = 'fixed'
  table.style.width = '100%'
  table.appendChild(document.createElement('tbody')).appendChild(clone)
  const container = source.closest('.v-table')
  if (!container) return table
  const outer = document.createElement('div')
  outer.className = [...container.classList].filter(name => name.startsWith('v-')).join(' ')
  outer.style.background = 'transparent'
  const wrapper = outer.appendChild(document.createElement('div'))
  wrapper.className = 'v-table__wrapper'
  wrapper.appendChild(table)
  return outer
}

export interface Preview {
  move: (point: { x: number, y: number }) => void
  rect: () => DOMRect
  destroy: () => void
}

export function createPreview (source: HTMLElement, origin: { x: number, y: number }, count: number): Preview {
  const rect = source.getBoundingClientRect()
  const { root, theme } = host(source)
  const el = document.createElement('div')
  el.className = ['v-sortable-preview', theme].filter(Boolean).join(' ')
  el.setAttribute('aria-hidden', 'true')
  el.style.top = `${rect.top}px`
  el.style.left = `${rect.left}px`
  el.style.width = `${rect.width}px`
  el.style.height = `${rect.height}px`

  const clone = source.cloneNode(true) as HTMLElement
  clone.removeAttribute('id')
  clone.querySelectorAll('[id]').forEach(child => child.removeAttribute('id'))
  // Ancestor-scoped rules (nested list indent) stop matching outside the tree, keep what they resolved to
  const style = getComputedStyle(source)
  ;[...style].filter(name => name.startsWith('--')).forEach(name => clone.style.setProperty(name, style.getPropertyValue(name)))
  clone.style.paddingInlineStart = style.paddingInlineStart
  el.appendChild(source instanceof HTMLTableRowElement ? wrapRow(source, clone) : clone)

  if (count > 1) {
    const badge = document.createElement('span')
    badge.className = 'v-sortable-preview__badge'
    badge.textContent = String(count)
    el.appendChild(badge)
  }

  root.appendChild(el)

  return {
    move (point) {
      el.style.translate = `${point.x - origin.x}px ${point.y - origin.y}px`
    },
    rect: () => (el.firstElementChild ?? el).getBoundingClientRect(),
    destroy () {
      el.remove()
    },
  }
}

export interface IndicatorState {
  rect: { top: number, left: number, width: number, height: number }
  kind: 'line' | 'box'
  accepted: boolean
  idle?: boolean
}

/** The part of `container` its scrollers and the viewport show */
export function visibleBox (container: Element) {
  let view = { top: 0, left: 0, bottom: window.innerHeight, right: window.innerWidth }
  for (const scroller of getScrollParents(container)) {
    const rect = scroller.getBoundingClientRect()
    view = {
      top: Math.max(view.top, rect.top),
      left: Math.max(view.left, rect.left),
      bottom: Math.min(view.bottom, rect.bottom),
      right: Math.min(view.right, rect.right),
    }
  }
  return view
}

export function clipToView (state: IndicatorState | null, container: Element): IndicatorState | null {
  if (!state) return null
  const view = visibleBox(container)
  // A line's thickness is pushed back inside instead of cut, a slot just past the edge still shows
  function span (start: number, size: number, min: number, max: number, push: boolean) {
    if (push) return [clamp(start, min, max - size), size]
    const from = Math.max(start, min)
    return [from, Math.min(start + size, max) - from]
  }
  const { rect } = state
  const line = state.kind === 'line'
  const [top, height] = span(rect.top, rect.height, view.top, view.bottom, line && rect.height <= rect.width)
  const [left, width] = span(rect.left, rect.width, view.left, view.right, line && rect.height > rect.width)
  return width > 0 && height > 0 ? { ...state, rect: { top, left, width, height } } : null
}

let indicator: HTMLElement | null = null

export function showIndicator (near: Element, state: IndicatorState | null) {
  if (!state) {
    indicator?.remove()
    indicator = null
    return
  }
  if (!indicator) {
    const { root, theme } = host(near)
    indicator = document.createElement('div')
    indicator.setAttribute('aria-hidden', 'true')
    root.appendChild(indicator)
    indicator.dataset.theme = theme ?? ''
  }
  indicator.className = [
    'v-sortable-indicator',
    `v-sortable-indicator--${state.kind}`,
    state.rect.height > state.rect.width && 'v-sortable-indicator--vertical',
    state.idle ? 'v-sortable-indicator--idle' : !state.accepted && 'v-sortable-indicator--rejected',
    indicator.dataset.theme,
  ].filter(Boolean).join(' ')
  const { top, left, width, height } = state.rect
  indicator.style.top = `${top}px`
  indicator.style.left = `${left}px`
  indicator.style.width = `${width}px`
  indicator.style.height = `${height}px`
}

let region: HTMLElement | null = null

export function announce (text: string) {
  if (!region) {
    region = document.createElement('div')
    region.className = 'v-sortable-live-region'
    region.setAttribute('aria-live', 'assertive')
    region.setAttribute('aria-atomic', 'true')
    document.body.appendChild(region)
  }
  // Clearing first makes screen readers repeat an identical message
  region.textContent = ''
  requestAnimationFrame(() => region!.textContent = text)
}
