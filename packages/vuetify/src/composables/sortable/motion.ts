// Utilities
import { onMounted, watch } from 'vue'
import { clamp, IN_BROWSER } from '@/util'

const ID = 'v-sortable-motion'

interface Landing {
  keys: ReadonlySet<unknown>
  rect: DOMRect
  at: number
}

let landing: Landing | null = null

/** Where the preview was let go, so dropped (or cancelled) rows glide from there into their slot */
export function setLanding (keys: ReadonlySet<unknown>, rect: DOMRect | null) {
  landing = rect ? { keys, rect, at: performance.now() } : null
}

// Commits can land a few ticks after the drop (before-move, parent round trip). Ceiling: a slower
// commit loses the glide from the cursor, its rows still slide from their previous position
function landingFor (key: unknown) {
  return hasLanding() && landing!.keys.has(key) ? landing!.rect : null
}

export function hasLanding () {
  return !!landing && performance.now() - landing.at < 1000
}

function rowsOf (el: HTMLElement) {
  return [...el.querySelectorAll<HTMLElement>('[data-sortable-index]')]
    .filter(row => row.closest('[data-sortable-container]') === el && !row.classList.contains('v-sortable-item--hidden'))
}

function duration (el: HTMLElement) {
  return parseFloat(getComputedStyle(el).getPropertyValue('--v-sortable-duration')) || 0
}

/** Layout position of a row, without the offset of a slide still in flight */
export function settledRect (row: HTMLElement) {
  const rect = row.getBoundingClientRect()
  if (!row.getAnimations().some(animation => animation.id === ID)) return rect
  const [x = 0, y = 0] = getComputedStyle(row).translate.split(' ').map(value => parseFloat(value) || 0)
  return new DOMRect(rect.x - x, rect.y - y, rect.width, rect.height)
}

/**
 * Slides rows from where they were painted to where the next render puts them (FLIP).
 * Runs only around sortable changes, so data loads and filtering don't animate.
 */
export function useSortableMotion (options: {
  el: () => HTMLElement | null | undefined
  /** Row keys by `data-sortable-index` */
  rows: () => readonly { key: unknown }[]
  vertical: () => boolean
  /** Other state whose change moves rows (placeholder, hidden rows, pending moves) */
  source: (() => unknown)[]
  active: () => boolean
}) {
  if (!IN_BROWSER) return

  // Separate sources, not one getter returning an array: that is a new array on every dependency
  // change, which re-ran the slides on every pointer move
  const source = [options.rows, ...options.source]
  let before: Map<unknown, { painted: DOMRect, layout: DOMRect }> | null = null

  // Not during setup: VTreeview wires `isOpen` after `useSortable`, and reading rows earlier caches them collapsed
  onMounted(() => {
    // `rows` already holds the next order here, the previous value matches what is still painted
    watch(source, (_, previous) => {
      const el = options.el()
      const painted = previous?.[0] as ReturnType<typeof options.rows> | undefined
      before = el && painted && options.active() && duration(el) ? new Map(rowsOf(el).map(row => [
        painted[Number(row.dataset.sortableIndex)]?.key,
        { painted: row.getBoundingClientRect(), layout: settledRect(row) },
      ])) : null
    }, { flush: 'pre' })

    watch(source, ([rows]) => {
      const el = options.el()
      const first = before
      before = null
      if (!el || !first) return
      const used = landing
      let glided = false
      const box = el.getBoundingClientRect()
      const timing = { id: ID, duration: duration(el), easing: getComputedStyle(el).getPropertyValue('--v-sortable-easing') || 'ease' }
      rowsOf(el).forEach(row => {
        const key = (rows as ReturnType<typeof options.rows>)[Number(row.dataset.sortableIndex)]?.key
        const previous = first.get(key)
        const landed = landingFor(key)
        const from = landed ?? previous?.painted
        if (!from) return
        glided ||= !!landed
        const to = settledRect(row)
        // Already sliding to this spot: restarting would reset its timing
        if (!landed && previous && Math.abs(previous.layout.left - to.left) < 1 && Math.abs(previous.layout.top - to.top) < 1) return
        row.getAnimations().filter(animation => animation.id === ID).forEach(animation => animation.cancel())
        // Glides start inside the container: a row translated past its edge grows a scrolling parent's
        // overflow (VDataTable's wrapper) and flashes a scrollbar. Full-width rows don't slide sideways at all
        const x = options.vertical() ? 0 : clamp(from.left, box.left, box.right - to.width) - to.left
        const y = clamp(from.top, box.top, box.bottom - to.height) - to.top
        if (Math.abs(x) < 1 && Math.abs(y) < 1) return
        row.animate([{ translate: `${x}px ${y}px` }, { translate: '0 0' }], timing)
      })
      // One glide per landing. Cleared after this flush, not now, so a cross-list drop animates in both lists
      if (glided) {
        queueMicrotask(() => {
          if (landing === used) landing = null
        })
      }
    }, { flush: 'post' })
  })
}
