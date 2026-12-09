// Styles
import './sortable.sass'

// Composables
import {
  addPending,
  cancelSession,
  grabWithKeyboard,
  pending,
  registerContainer,
  session,
} from './context'
import { hasLanding, settledRect, useSortableMotion } from './motion'
import { insert, move, remove } from './move'
import { announce, clipToView, visibleBox } from './overlay'
import { hit } from './resolve'
import { between, depthRange, flatten, height, into, current as positionOf, sameTarget, subtreeKeys } from './tree'
import { useLocale, useRtl } from '@/composables/locale'

// Utilities
import { computed, onMounted, onScopeDispose, watch } from 'vue'
import { convertToUnit, isFunction, isString, propsFactory } from '@/util'

// Types
import type { PropType } from 'vue'
import type { SortableAim, SortableContainer, SortableSession } from './context'
import type { TreeWrite } from './move'
import type { IndicatorState } from './overlay'
import type { PointHit, RenderedRow, SortableOrientation } from './resolve'
import type {
  SortableDropIndicator,
  SortableDropPosition,
  SortableItemSlot,
  SortableMove,
  SortablePlace,
  SortableVia,
} from './sortable.types'
import type { SortableTarget } from './tree'

export type { SortableOrientation } from './resolve'
export type { SortableDropIndicator, SortableDropPosition, SortableItemSlot, SortableMove, SortablePlace, SortableVia }

export interface SortableProps {
  sortable: boolean | 'handle' | undefined
  group: string | undefined
  canDrop: ((move: SortableMove<any>) => boolean) | undefined
  beforeMove: ((move: SortableMove<any>, items: any[]) => boolean | Promise<boolean>) | undefined
  dropPosition: SortableDropPosition
  dropIndicator?: SortableDropIndicator
  dropIndicatorSize: number | string | undefined
  maxDepth: number | string | undefined
}

export const makeSortableProps = propsFactory({
  sortable: [Boolean, String] as PropType<boolean | 'handle'>,
  group: String,
  canDrop: Function as PropType<(move: SortableMove<any>) => boolean>,
  beforeMove: Function as PropType<(move: SortableMove<any>, items: any[]) => boolean | Promise<boolean>>,
  dropPosition: {
    type: String as PropType<SortableDropPosition>,
    default: 'between',
  },
  dropIndicator: {
    type: String as PropType<SortableDropIndicator>,
    default: 'line',
  },
  dropIndicatorSize: [Number, String],
  maxDepth: [Number, String],
}, 'sortable')

export interface SortableOptions<T> {
  items: () => readonly T[]
  access: TreeWrite<T>
  title: (item: T) => string
  update: (items: T[], move: SortableMove<T>) => void
  el: () => HTMLElement | null | undefined
  orientation?: () => SortableOrientation
  isOpen?: (key: unknown) => boolean
  open?: (key: unknown) => void
  selections?: () => ReadonlySet<unknown>[]
  disabled?: () => boolean
  /** px per tree level, for pointer depth and the indicator */
  indent?: () => number
  /** Brings a row that may not be rendered into view (virtual lists) */
  scrollTo?: (index: number) => void
}

const EXPAND_DELAY = 600

let uid = 0

export function useSortable<T> (props: SortableProps, options: SortableOptions<T>) {
  const id = `v-sortable-${uid++}`
  const { t } = useLocale()
  const { isRtl } = useRtl()
  const { access } = options
  const orientation = () => options.orientation?.() ?? 'vertical'
  const enabled = () => !!props.sortable && !options.disabled?.()

  const displayItems = computed(() => {
    let items = options.items()
    for (const entry of pending.value) {
      if (entry.target !== id) continue
      const next = entry.source === id
        ? move(items, entry.keys, entry.placement, access)
        : insert(items, entry.items as T[], entry.placement, access)
      if (next) items = next
    }
    return items
  })

  const rows = computed(() => flatten(displayItems.value, { ...access, isOpen: options.isOpen }))
  const rowIndex = computed(() => new Map(rows.value.map((row, index) => [row.key, index])))

  const pendingKeys = computed(() => new Set(pending.value.flatMap(entry => [...entry.keys])))
  const draggingKeys = computed(() => session.value?.source.id === id ? session.value.keys : null)
  const usesPlaceholder = () => props.dropIndicator === 'placeholder'
  const hiddenKeys = computed(() => usesPlaceholder() && draggingKeys.value ? subtreeKeys(rows.value, draggingKeys.value) : null)

  const placeholder = computed(() => {
    const current = session.value
    if (!usesPlaceholder() || !current || !enabled()) return null
    if (current.over === id && current.aim?.place) return current.aim.place
    if (current.source.id !== id || current.aim?.place) return null
    return positionOf(rows.value, current.keys.values().next().value, hiddenKeys.value!)
  })

  function find (key: unknown, list: readonly T[] = displayItems.value): T | null {
    for (const item of list) {
      if (access.key(item) === key) return item
      const children = access.children(item)
      const found = children?.length ? find(key, children) : null
      if (found) return found
    }
    return null
  }

  function parentOf (key: unknown) {
    return rows.value[rowIndex.value.get(key) ?? -1]?.parent ?? null
  }

  function buildMove (current: SortableSession, target: SortableTarget, via: SortableVia): SortableMove<T> {
    const source = current.source
    const firstParent = source.id === id ? parentOf(current.keys.values().next().value) : null
    return {
      items: current.items as T[],
      from: { group: source.group(), parent: firstParent == null ? null : find(firstParent) },
      to: {
        group: props.group,
        parent: target.parent == null ? null : find(target.parent),
        before: target.before == null ? null : find(target.before),
        after: target.after == null ? null : find(target.after),
        into: target.into == null ? null : find(target.into),
      },
      via,
    }
  }

  function validate (current: SortableSession, target: SortableTarget, via: SortableVia) {
    const maxDepth = Number(props.maxDepth)
    if (maxDepth && target.depth + Math.max(...current.items.map(item => height(item as T, access))) > maxDepth) return false
    return props.canDrop?.(buildMove(current, target, via)) !== false
  }

  function renderedRows () {
    const el = options.el()
    if (!el) return []
    const result: (RenderedRow & { el: HTMLElement })[] = []
    for (const row of el.querySelectorAll<HTMLElement>('[data-sortable-index]')) {
      if (row.closest('[data-sortable-container]') !== el) continue
      const index = Number(row.dataset.sortableIndex)
      const data = rows.value[index]
      if (!data || hiddenKeys.value?.has(data.key)) continue
      const mode = props.dropPosition === 'between' || !data.nestable
        ? (props.dropPosition === 'into' ? 'full' : 'none')
        : props.dropPosition === 'into' ? 'full' : 'middle'
      result.push({ index, rect: settledRect(row), into: mode, el: row })
    }
    return result.sort((a, b) => a.index - b.index)
  }

  function measureIndent (rendered: ReturnType<typeof renderedRows>) {
    if (options.indent) return options.indent()
    let base: { depth: number, padding: number } | null = null
    for (const row of rendered) {
      const depth = rows.value[row.index].depth
      const padding = parseFloat(getComputedStyle(row.el).paddingInlineStart) || 0
      if (!base) base = { depth, padding }
      else if (depth !== base.depth) return Math.abs((padding - base.padding) / (depth - base.depth)) || 16
    }
    return 16
  }

  function indicatorFor (target: SortableTarget, rendered: ReturnType<typeof renderedRows>, accepted: boolean): IndicatorState | null {
    const el = options.el()
    if (!el) return null
    const box = el.getBoundingClientRect()
    if (target.into != null) {
      const row = rendered.find(r => rows.value[r.index].key === target.into)
      return { kind: 'box', rect: row?.rect ?? box, accepted }
    }
    const indent = measureIndent(rendered)
    const vertical = orientation() === 'vertical'
    const excluded = draggingKeys.value ? subtreeKeys(rows.value, draggingKeys.value) : new Set()
    const usable = rendered.filter(r => !excluded.has(rows.value[r.index].key))
    const prev = usable.findLast(r => r.index < target.slot)
    const next = usable.find(r => r.index >= target.slot)
    const wrapped = !!prev && !!next && next.rect.top >= prev.rect.bottom - 1
    const anchor = vertical || wrapped ? (prev ?? next) : (next ?? prev)
    const thickness = Number(props.dropIndicatorSize) || 2
    if (!anchor) return { kind: 'line', rect: { top: box.top, left: box.left, width: box.width, height: thickness }, accepted }
    const rect = anchor.rect
    const own = rendered.find(r => (
      excluded.has(rows.value[r.index].key) && r.index > (prev?.index ?? -1) && r.index < (next?.index ?? Infinity)
    ))
    if (!vertical) {
      const start = (r: DOMRect) => isRtl.value ? r.right : r.left
      const end = (r: DOMRect) => isRtl.value ? r.left : r.right
      const x = own ? start(own.rect)
        : prev && next && !wrapped ? (end(prev.rect) + start(next.rect)) / 2
        : anchor === next ? start(rect) : end(rect)
      const { top, height } = own?.rect ?? rect
      return { kind: 'line', rect: { top, left: x - thickness / 2, width: thickness, height }, accepted }
    }
    const y = own ? own.rect.top
      : prev && next ? (prev.rect.bottom + next.rect.top) / 2
      : anchor === prev ? rect.bottom : rect.top
    const padding = parseFloat(getComputedStyle(anchor.el).paddingInlineStart) || 0
    const inset = Math.max(0, padding + (target.depth - rows.value[anchor.index].depth) * indent)
    const width = Math.max(rect.width - inset, 16)
    const left = isRtl.value ? rect.right - inset - width : rect.left + inset
    return { kind: 'line', rect: { top: y - thickness / 2, left, width, height: thickness }, accepted }
  }

  function aimAt (
    current: SortableSession,
    target: SortableTarget | null,
    rendered: ReturnType<typeof renderedRows>,
    via: SortableVia,
  ): SortableAim {
    if (!target) return { target: null, accepted: false, indicator: null }
    if (current.source.id === id && current.keys.size === 1) {
      const excluded = subtreeKeys(rows.value, current.keys)
      const [key] = current.keys
      if (sameTarget(target, positionOf(rows.value, key, excluded))) {
        if (usesPlaceholder()) return { target: null, accepted: false, indicator: null, place: target }
        const indicator = clipToView(indicatorFor(target, rendered, true), options.el()!)
        return { target: null, accepted: false, indicator: indicator && { ...indicator, idle: true } }
      }
    }
    const accepted = validate(current, target, via)
    const place = accepted && target.into == null && usesPlaceholder() ? target : null
    return { target, accepted, indicator: place ? null : clipToView(indicatorFor(target, rendered, accepted), options.el()!), place }
  }

  // Rows pass under the preview every frame while auto-scrolling, so target the edge being scrolled
  // toward instead: its line sits clipped on that edge and holds still
  function pointerHit (
    current: SortableSession,
    point: { x: number, y: number },
    rendered: readonly RenderedRow[],
  ): PointHit | SortableAim | null {
    const vertical = orientation() === 'vertical'
    const scroll = vertical ? current.scrolling?.dy : orientation() === 'horizontal' ? current.scrolling?.dx : 0
    if (scroll) {
      const view = visibleBox(options.el()!)
      point = vertical
        ? { x: point.x, y: scroll > 0 ? view.bottom : view.top }
        : { x: scroll > 0 ? view.right : view.left, y: point.y }
    }
    const found = hit(point, rendered, orientation(), isRtl.value)
    if (!found) return null
    if (scroll) {
      const { rect } = rendered.find(r => r.index === found.index)!
      const reaches = vertical ? rect.top <= point.y && rect.bottom >= point.y : rect.left <= point.x && rect.right >= point.x
      const previous = session.value
      // A virtual list renders rows for the new scroll position a frame later, keep the edge target until then
      if (!reaches && previous?.over === id && previous.aim) return previous.aim
    }
    if (props.dropPosition === 'into') found.edge = 'into'
    else if (scroll) found.edge = (scroll > 0) !== (!vertical && isRtl.value) ? 'after' : 'before'
    return found
  }

  function contains (rect: DOMRect, point: { x: number, y: number }) {
    return point.x >= rect.left && point.x <= rect.right && point.y >= rect.top && point.y <= rect.bottom
  }

  function overPlaceholder (point: { x: number, y: number }) {
    const rect = options.el()?.querySelector('[data-sortable-placeholder]')?.getBoundingClientRect()
    return !!rect && contains(rect, point)
  }

  function placeholderIndex (keys: readonly unknown[], parent?: unknown) {
    const target = placeholder.value
    if (!target || target.into != null) return -1
    if (parent === undefined) {
      if (keys.length && !rowIndex.value.has(keys[0])) return -1
      parent = keys.length ? parentOf(keys[0]) : null
    }
    if (target.parent !== parent) return -1
    if (target.before != null) return keys.indexOf(target.before)
    if (target.after != null) {
      const index = keys.indexOf(target.after)
      return index < 0 ? -1 : index + 1
    }
    return 0
  }

  function placeholderProps (): Record<string, unknown> {
    const current = session.value
    if (!current) return {}
    const size = props.dropIndicatorSize
    const vertical = orientation() !== 'horizontal'
    const base = vertical ? current.size.height : current.size.width
    const extent = size == null ? `${base}px`
      : isString(size) && size.endsWith('%') ? `${base * parseFloat(size) / 100}px`
      : convertToUnit(size)
    return {
      class: 'v-sortable-placeholder',
      'data-sortable-placeholder': '',
      'aria-hidden': 'true',
      style: vertical
        ? { height: extent, borderRadius: current.radius }
        : { width: extent, height: `${current.size.height}px`, borderRadius: current.radius },
    }
  }

  let pendingCount = 0
  useSortableMotion({
    el: options.el,
    rows: () => rows.value,
    vertical: () => orientation() === 'vertical',
    // A string, not the target object: aim rebuilds that on every pointer move, which would restart every slide
    source: [
      () => placeholder.value && `${placeholder.value.slot}:${placeholder.value.depth}`,
      () => hiddenKeys.value,
      () => pending.value,
    ],
    active: () => {
      const settled = pending.value.length !== pendingCount
      pendingCount = pending.value.length
      return !!session.value || settled || hasLanding()
    },
  })

  let expandTimer = -1
  let expandKey: unknown = null
  function scheduleExpand (key: unknown) {
    if (key === expandKey) return
    clearTimeout(expandTimer)
    expandKey = key
    if (key == null || !options.open) return
    expandTimer = window.setTimeout(() => options.open!(key), EXPAND_DELAY)
  }

  const container: SortableContainer = {
    id,
    el: () => options.el() ?? null,
    group: () => props.group,
    canStart (row, target) {
      if (!enabled()) return false
      const data = rows.value[Number(row.dataset.sortableIndex)]
      if (!data || pendingKeys.value.has(data.key) || row.hasAttribute('data-sortable-disabled')) return false
      if (target.closest('input, textarea, select, [contenteditable="true"]')) return false
      return props.sortable !== 'handle' || !!target.closest('[data-sortable-handle]')
    },
    grab (index) {
      const row = rows.value[index]
      if (!row) return null
      const selected = options.selections?.().find(set => set.size > 1 && set.has(row.key))
      if (!selected) return { keys: new Set([row.key]), items: [row.item] }

      const keys = new Set<unknown>()
      const items: T[] = []
      function walk (list: readonly T[], inside: boolean) {
        for (const item of list) {
          const key = access.key(item)
          const picked = !inside && selected!.has(key)
          if (picked) {
            keys.add(key)
            items.push(item)
          }
          const children = access.children(item)
          if (children?.length) walk(children, inside || picked)
        }
      }
      walk(displayItems.value, false)
      return { keys, items }
    },
    aim (current) {
      const rendered = renderedRows()
      const point = { x: current.point.x + current.offset.x, y: current.point.y + current.offset.y }
      const held = placeholder.value
      if (held && (session.value?.over === id || current.source.id === id)) {
        const inGap = orientation() === 'grid' && !rendered.some(row => contains(row.rect, point))
        if (inGap || overPlaceholder(point)) return aimAt(current, held, rendered, 'pointer')
      }
      const own = current.source.id === id
      const excluded = own ? subtreeKeys(rows.value, current.keys) : new Set<unknown>()
      if (!rows.value.length) {
        scheduleExpand(null)
        return aimAt(current, { parent: null, before: null, after: null, into: null, depth: 0, slot: 0 }, rendered, 'pointer')
      }
      const found = pointerHit(current, point, rendered)
      if (!found || 'target' in found) return found
      const row = rows.value[found.index]
      if (own && excluded.has(row.key)) {
        let start = found.index
        while (start > 0 && excluded.has(rows.value[start - 1].key)) start--
        found.index = start
        found.edge = 'before'
      }

      let target: SortableTarget
      if (found.edge === 'into') {
        if (row.nestable) {
          target = into(rows.value, found.index, access, excluded)
          scheduleExpand(row.expanded ? null : row.key)
        } else {
          scheduleExpand(null)
          const parent = row.parent == null ? -1 : rowIndex.value.get(row.parent) ?? -1
          target = parent >= 0
            ? into(rows.value, parent, access, excluded)
            : { parent: null, before: null, after: access.key(displayItems.value.at(-1)!), into: null, depth: 0, slot: rows.value.length }
        }
      } else {
        scheduleExpand(null)
        const gap = placeholder.value?.slot ?? (own ? rowIndex.value.get(current.keys.values().next().value) : undefined)
        if (orientation() === 'grid' && gap != null) found.edge = found.index < gap ? 'before' : 'after'
        const slot = found.edge === 'before' ? found.index : found.index + 1
        const sourceDepth = own ? rows.value[rowIndex.value.get(current.keys.values().next().value) ?? 0]?.depth ?? 0 : row.depth
        const indent = measureIndent(rendered)
        const delta = indent ? Math.round((current.point.x - current.origin.x) / indent) * (isRtl.value ? -1 : 1) : 0
        target = between(rows.value, slot, sourceDepth + delta, excluded)
      }
      return aimAt(current, target, rendered, 'pointer')
    },
    commit (current, aim) {
      commit(current, aim.target!, current.via)
    },
    remove (keys, change) {
      const next = remove(options.items(), keys, access).items
      options.update(next, change as SortableMove<T>)
    },
    step (current, key) {
      const own = current.source.id === id
      if (!own) return null
      const excluded = subtreeKeys(rows.value, current.keys)
      const base = current.aim?.target ?? positionOf(rows.value, current.keys.values().next().value, excluded)
      if (!base) return null
      const vertical = orientation() === 'vertical'
      const back = vertical ? 'ArrowUp' : (isRtl.value ? 'ArrowRight' : 'ArrowLeft')
      const forward = vertical ? 'ArrowDown' : (isRtl.value ? 'ArrowLeft' : 'ArrowRight')
      const outdent = isRtl.value ? 'ArrowRight' : 'ArrowLeft'
      const indent = isRtl.value ? 'ArrowLeft' : 'ArrowRight'

      // Step over the remaining rows so slots that only differ by dragged rows count once
      const remaining = rows.value.flatMap((row, index) => excluded.has(row.key) ? [] : [index])
      const toSlot = (position: number) => position < remaining.length ? remaining[position] : rows.value.length
      let position = remaining.filter(index => index < (base.into != null ? base.slot + 1 : base.slot)).length
      let depth = base.depth
      if (key === back) position--
      else if (key === forward) position++
      else if (key === 'Home') position = 0
      else if (key === 'End') position = remaining.length
      else if (vertical && (key === outdent || key === indent)) {
        const [min, max] = depthRange(rows.value, toSlot(position), excluded)
        const next = depth + (key === indent ? 1 : -1)
        if (next < min || next > max) return current.aim
        depth = next
      } else return null

      position = Math.max(0, Math.min(remaining.length, position))
      const slot = toSlot(position)
      const target = between(rows.value, slot, depth, excluded)
      const aim = aimAt({ ...current, aim: null }, target, renderedRows(), 'keyboard')
      scrollToSlot(slot)
      announcePosition(current, target, aim.accepted)
      return aim.target ? aim : { target, accepted: false, indicator: null }
    },
  }

  function scrollToSlot (slot: number) {
    const index = Math.min(slot, rows.value.length - 1)
    const row = options.el()?.querySelector(`[data-sortable-index="${index}"]`)
    if (row) row.scrollIntoView({ block: 'nearest' })
    else options.scrollTo?.(index)
  }

  function siblingsOf (target: SortableTarget) {
    const parent = target.parent == null ? null : find(target.parent)
    return (parent ? access.children(parent) : displayItems.value) ?? []
  }

  function announcePosition (current: SortableSession, target: SortableTarget, accepted: boolean) {
    const name = options.title(current.items[0] as T)
    if (!accepted) return announce(t('$vuetify.sortable.rejected', name))
    const siblings = siblingsOf(target).filter(item => !current.keys.has(access.key(item)))
    const keys = siblings.map(access.key)
    const position = target.before != null ? keys.indexOf(target.before) + 1
      : target.after != null ? keys.indexOf(target.after) + 2
      : 1
    announce(t('$vuetify.sortable.moved', name, position, siblings.length + 1))
  }

  async function commit (current: SortableSession, target: SortableTarget, via: SortableVia) {
    const change = buildMove(current, target, via)
    const source = current.source
    const placement = { parent: target.parent, before: target.before, after: target.after }
    const own = source.id === id
    const isFlatInto = target.into != null && !access.withChildren

    function apply () {
      const base = options.items()
      if (isFlatInto) {
        source.remove(current.keys, change)
        return
      }
      const next = own
        ? move(base, current.keys, placement, access)
        : insert(base, current.items as T[], placement, access)
      if (!next) return
      if (!own) source.remove(current.keys, change)
      options.update(next, change)
      announce(t('$vuetify.sortable.dropped', options.title(current.items[0] as T)))
    }

    if (!props.beforeMove) return apply()

    const preview = isFlatInto ? options.items()
      : own ? move(options.items(), current.keys, placement, access)
      : insert(options.items(), current.items as T[], placement, access)
    const done = addPending({
      source: source.id,
      target: id,
      keys: current.keys,
      items: current.items,
      placement: isFlatInto ? { parent: null, before: null, after: null } : placement,
    })
    let approved = false
    try {
      approved = await props.beforeMove(change, (preview ?? options.items()) as T[])
    } catch {}
    done()
    if (approved) apply()
    else announce(t('$vuetify.sortable.cancelled', options.title(current.items[0] as T)))
  }

  let unregister: (() => void) | undefined
  function syncRegistration () {
    if (enabled() && !unregister) unregister = registerContainer(container)
    else if (!enabled() && unregister) {
      unregister()
      unregister = undefined
    }
  }
  onMounted(() => {
    syncRegistration()
    watch(enabled, syncRegistration)
  })
  onScopeDispose(() => {
    unregister?.()
    clearTimeout(expandTimer)
    if (session.value?.source.id === id) cancelSession()
  })

  function rowProps (key: unknown): Record<string, unknown> {
    if (!enabled()) return {}
    const index = rowIndex.value.get(key)
    return {
      'data-sortable-index': index,
      class: {
        'v-sortable-item--dragging': !!draggingKeys.value?.has(key),
        'v-sortable-item--hidden': !!hiddenKeys.value?.has(key),
        'v-sortable-item--pending': pendingKeys.value.has(key),
      },
    }
  }

  function handleProps (key: unknown): Record<string, unknown> {
    if (!enabled()) return {}
    const item = find(key)
    return {
      'data-sortable-handle': '',
      role: 'button',
      tabindex: 0,
      'aria-label': t('$vuetify.sortable.handle', item ? options.title(item) : ''),
      'aria-roledescription': t('$vuetify.sortable.roleDescription'),
      onKeydown (e: KeyboardEvent) {
        if (e.key !== ' ' && e.key !== 'Enter') return
        const row = (e.currentTarget as HTMLElement).closest<HTMLElement>('[data-sortable-index]')
        if (!row || !container.canStart(row, e.currentTarget as HTMLElement)) return
        e.preventDefault()
        e.stopPropagation()
        if (!grabWithKeyboard(container, row)) return
        const name = item ? options.title(item) : ''
        const index = rowIndex.value.get(key) ?? 0
        announce(t('$vuetify.sortable.grabbed', name, index + 1, rows.value.length))
      },
      onClick (e: MouseEvent) {
        e.stopPropagation()
      },
    }
  }

  function actions (key: unknown) {
    function run (direction: 'ArrowUp' | 'ArrowDown') {
      const index = rowIndex.value.get(key)
      const row = index == null ? null : rows.value[index]
      if (!row) return
      const keys = new Set([key])
      const fake: SortableSession = {
        source: container,
        keys,
        items: [row.item],
        via: 'keyboard',
        origin: { x: 0, y: 0 },
        point: { x: 0, y: 0 },
        offset: { x: 0, y: 0 },
        over: id,
        aim: null,
        scrolling: null,
        size: { width: 0, height: 0 },
        radius: '',
      }
      const aim = container.step!(fake, direction)
      if (aim?.target && aim.accepted) commit(fake, aim.target, 'action')
    }
    return {
      moveUp: () => run('ArrowUp'),
      moveDown: () => run('ArrowDown'),
    }
  }

  return {
    sortableId: id,
    displayItems,
    rows,
    rowProps,
    handleProps,
    actions,
    isDragging: (key: unknown) => !!draggingKeys.value?.has(key),
    isPending: (key: unknown) => pendingKeys.value.has(key),
    isHidden: (key: unknown) => !!hiddenKeys.value?.has(key),
    placeholderIndex,
    placeholderProps,
    containerProps: computed(() => enabled() ? {
      'data-sortable-container': id,
      class: { 'v-sortable--dragging': session.value?.over === id },
    } : {}),
  }
}

export function fieldAccess<T> (key: (item: T) => unknown, children: unknown): TreeWrite<T> {
  const field = isString(children) ? children : null
  return {
    key,
    children: item => (field ? (item as any)?.[field] : isFunction(children) ? children(item) : undefined),
    withChildren: field ? (item, list) => ({ ...item, [field]: list }) : undefined,
  }
}
