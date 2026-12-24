// Composables
import { useDisplay } from '@/composables/display'
import { useElementSize } from '@/composables/resizeObserver'

// Utilities
import { computed, nextTick, onScopeDispose, ref, shallowRef, toRaw, watch } from 'vue'
import { clamp, debounce, getPropertyFromItem, IN_BROWSER, isFunction, isNullOrUndefined, isUndefined, propsFactory } from '@/util'

// Types
import type { PropType, Ref } from 'vue'
import type { ScrollToPosition } from './virtual.types'
import type { SelectItemKey } from '@/util'

export type { ScrollToPosition }

const UP = -1
const DOWN = 1

/** Determines how large each batch of items should be, and the rendered margin when overscan is not set */
const BUFFER_PX = 100

type VirtualProps = {
  itemHeight: number | string | ((item: any, index: number) => number) | null | undefined
  itemKey: SelectItemKey
  height: number | string | undefined
  overscan: number | string | null
}

export const makeVirtualProps = propsFactory({
  itemHeight: {
    type: [Number, String, Function] as PropType<number | string | ((item: any, index: number) => number)>,
    default: null,
  },
  itemKey: {
    type: [String, Array, Function] as PropType<SelectItemKey>,
    default: null,
  },
  height: [Number, String],
  overscan: {
    type: [Number, String],
    default: null, // null for 100px fallback in v4.x, use actual number after switching to v0
    validator: (value: number | string | null) => isNullOrUndefined(value) || Number(value) >= 0,
  },
}, 'virtual')

export function useVirtual <T> (props: VirtualProps, items: Ref<readonly T[]>) {
  const display = useDisplay()

  const itemHeight = shallowRef(0)
  watch(() => isFunction(props.itemHeight)
    ? (items.value.length ? props.itemHeight(items.value[0], 0) : 0)
    : parseFloat(props.itemHeight || 0), value => {
    itemHeight.value = value
  }, { immediate: true })

  const first = shallowRef(0)
  const last = shallowRef(Math.ceil(
    // Assume 16px items filling the entire screen height if
    // not provided. This is probably incorrect but it minimises
    // the chance of ending up with empty space at the bottom.
    // The default value is set here to avoid poisoning getSize()
    (parseInt(props.height!) || display.height.value) / (itemHeight.value || 16)
  ) || 1)
  const paddingTop = shallowRef(0)
  const paddingBottom = shallowRef(0)

  /** The scrollable element */
  const containerRef = ref<HTMLElement>()
  /** An element marking the top of the scrollable area,
   * used to add an offset if there's padding or other elements above the virtual list */
  const markerRef = ref<HTMLElement>()
  /** markerRef's offset from the top of the scrollable content, lazily evaluated */
  let markerOffset = 0
  /** The initial window is a guess that scrolling alone never shrinks */
  let fitWindow = false

  const { height: containerHeight } = useElementSize(containerRef)
  const viewportHeight = computed(() => {
    return containerRef.value === document.documentElement
      ? display.height.value
      : containerHeight.value || parseInt(props.height!) || 0
  })
  /** All static elements have been rendered and we have an assumed item height */
  const hasInitialRender = computed(() => {
    return !!(containerRef.value && markerRef.value && viewportHeight.value && itemHeight.value)
  })

  function getSizeKey (item: T) {
    return getPropertyFromItem(item, props.itemKey, toRaw(item))
  }

  let sizeKeys = items.value.map(getSizeKey)
  let sizes = Array.from<number | null>({ length: items.value.length })
  let offsets = Array.from<number>({ length: items.value.length })
  let heights = new Map<number, number>()
  const updateTime = shallowRef(0)
  let targetScrollIndex = -1
  let targetScrollPosition: ScrollToPosition = 'start'
  let targetScrollHeight = 0
  let anchorShift = 0
  let lastScrollTop = 0
  let scrollVelocity = 0
  let lastScrollTime = 0

  function getMarkerOffset () {
    const container = containerRef.value!
    let el = markerRef.value as HTMLElement | null
    let offset = 0
    while (el && el !== container && container.contains(el)) {
      offset += el.offsetTop
      el = el.offsetParent as HTMLElement | null
    }
    return el && el !== container ? offset - container.offsetTop - container.clientTop : offset
  }

  function getSize (index: number) {
    return sizes[index] || (isFunction(props.itemHeight) ? props.itemHeight(items.value[index], index) : itemHeight.value)
  }

  const updateOffsets = debounce(() => {
    const start = performance.now()
    const anchor = !~targetScrollIndex && lastScrollTop > markerOffset ? calculateIndex(lastScrollTop - markerOffset) : 0
    const anchorOffset = offsets[anchor]
    offsets[0] = 0
    const length = items.value.length
    for (let i = 1; i <= length; i++) {
      offsets[i] = (offsets[i - 1] || 0) + getSize(i - 1)
    }
    updateTime.value = Math.max(updateTime.value, performance.now() - start)

    // A new size estimate moves every unmeasured item above the viewport
    const shift = isUndefined(anchorOffset) ? 0 : offsets[anchor]! - anchorOffset
    if (anchor && shift && containerRef.value) {
      containerRef.value.scrollTop += shift
      lastScrollTop = containerRef.value.scrollTop
      _calculateVisibleItems()
    } else {
      calculateVisibleItems()
    }
  }, updateTime)

  const unwatch = watch(hasInitialRender, v => {
    if (!v) return
    // First render is complete, update offsets and visible
    // items in case our assumed item height was incorrect

    unwatch()
    markerOffset = getMarkerOffset()
    fitWindow = true
    updateOffsets.immediate()
    calculateVisibleItems()

    if (!~targetScrollIndex) return

    nextTick(() => {
      IN_BROWSER && window.requestAnimationFrame(() => {
        if (~targetScrollIndex) scrollToIndex(targetScrollIndex, targetScrollPosition)
      })
    })
  })

  watch(() => props.itemHeight, () => {
    if (isFunction(props.itemHeight)) updateOffsets.immediate()
  })

  onScopeDispose(() => {
    updateOffsets.clear()
  })

  function estimateItemHeight () {
    let total = 0
    for (const count of heights.values()) total += count

    let seen = 0
    for (const height of [...heights.keys()].sort((a, b) => a - b)) {
      seen += heights.get(height)!
      if (seen * 2 >= total) return height
    }
    return itemHeight.value
  }

  function handleItemResize (index: number, height: number) {
    const prevHeight = sizes[index]
    const prevItemHeight = itemHeight.value
    const prevSize = getSize(index)

    if (height > 0) {
      if (prevHeight) {
        const count = heights.get(prevHeight)! - 1
        count ? heights.set(prevHeight, count) : heights.delete(prevHeight)
      }
      heights.set(height, (heights.get(height) ?? 0) + 1)
      itemHeight.value = estimateItemHeight()
    }

    sizes[index] = height
    if (prevSize !== getSize(index) || (!isFunction(props.itemHeight) && prevItemHeight !== itemHeight.value)) {
      updateOffsets()
    }
  }

  function calculateOffset (index: number) {
    index = clamp(index, 0, items.value.length)
    const whole = Math.floor(index)
    const fraction = index % 1
    const next = whole + 1
    const wholeOffset = offsets[whole] || 0
    const nextOffset = offsets[next] || wholeOffset
    return wholeOffset + (nextOffset - wholeOffset) * fraction
  }

  function calculateIndex (scrollTop: number) {
    return binaryClosest(offsets, scrollTop)
  }

  watch(viewportHeight, (val, oldVal) => {
    calculateVisibleItems()
    if (val < oldVal) {
      requestAnimationFrame(() => {
        scrollVelocity = 0
        calculateVisibleItems()
      })
    }
  })

  let scrollTimeout = -1
  function handleScroll () {
    if (!containerRef.value || !markerRef.value) return

    const scrollTop = containerRef.value.scrollTop
    const scrollTime = performance.now()
    const scrollDeltaT = scrollTime - lastScrollTime

    if (scrollDeltaT > 500) {
      scrollVelocity = Math.sign(scrollTop - lastScrollTop)

      // Not super important, only update at the
      // start of a scroll sequence to avoid reflows
      markerOffset = getMarkerOffset()
    } else {
      scrollVelocity = scrollTop - lastScrollTop
    }

    lastScrollTop = scrollTop
    lastScrollTime = scrollTime

    window.clearTimeout(scrollTimeout)
    scrollTimeout = window.setTimeout(handleScrollend, 500)

    calculateVisibleItems()
  }
  function handleScrollend () {
    if (!containerRef.value || !markerRef.value) return

    scrollVelocity = 0
    lastScrollTime = 0

    window.clearTimeout(scrollTimeout)
    calculateVisibleItems()
  }

  let raf = -1
  function calculateVisibleItems () {
    cancelAnimationFrame(raf)
    raf = requestAnimationFrame(_calculateVisibleItems)
  }
  function _calculateVisibleItems () {
    if (!containerRef.value || !viewportHeight.value || !itemHeight.value) return
    const scrollTop = lastScrollTop - markerOffset
    const direction = Math.sign(scrollVelocity)

    const overscan = isNullOrUndefined(props.overscan) ? undefined : parseInt(props.overscan, 10)

    const startIndex = isUndefined(overscan) ? calculateIndex(Math.max(0, scrollTop - BUFFER_PX)) : calculateIndex(scrollTop) - overscan
    const start = clamp(startIndex, 0, items.value.length)

    const viewportEnd = scrollTop + viewportHeight.value
    const endIndex = (isUndefined(overscan) ? calculateIndex(viewportEnd + BUFFER_PX) : calculateIndex(viewportEnd) + overscan) + 1
    const end = clamp(endIndex, start + 1, items.value.length)

    if (!isUndefined(overscan) || fitWindow) {
      fitWindow = false
      first.value = start
      last.value = end
    } else if (
      // Only update the side we're scrolling towards,
      // the other side will be updated incidentally
      (direction !== UP || start < first.value) &&
      (direction !== DOWN || end > last.value)
    ) {
      const topOverflow = calculateOffset(first.value) - calculateOffset(start)
      const bottomOverflow = calculateOffset(end) - calculateOffset(last.value)
      const bufferOverflow = Math.max(topOverflow, bottomOverflow)

      if (bufferOverflow > BUFFER_PX) {
        first.value = start
        last.value = end
      } else {
        // Only update the side that's reached its limit if there's still buffer left
        if (start <= 0) first.value = start
        if (end >= items.value.length) {
          last.value = end
          first.value = start
        }
      }
    }

    paddingTop.value = calculateOffset(first.value)
    paddingBottom.value = calculateOffset(items.value.length) - calculateOffset(last.value)
  }

  function calculateScrollTop (index: number, position: ScrollToPosition) {
    const offset = calculateOffset(index)
    const scrollport = containerRef.value?.clientHeight || viewportHeight.value
    if (position === 'center') return Math.max(0, offset + markerOffset - scrollport / 2 + getSize(index) / 2)
    if (position === 'end') return Math.max(0, offset + markerOffset - scrollport + getSize(index))
    return offset
  }

  function scrollToIndex (index: number, position: ScrollToPosition = 'start') {
    if (targetScrollIndex !== index) targetScrollHeight = 0
    anchorShift = 0

    const offset = calculateOffset(index)
    if (!containerRef.value || (index && !offset)) {
      targetScrollIndex = index
      targetScrollPosition = position
      return
    }

    // Move the window first so paddingTop/Bottom make scrollHeight large enough
    // before we assign scrollTop (otherwise the browser clamps the scroll).
    const itemSize = itemHeight.value || 16
    const buffer = isNullOrUndefined(props.overscan) ? Math.ceil(BUFFER_PX / itemSize) : parseInt(props.overscan, 10)
    const viewport = Math.max(1, Math.ceil((viewportHeight.value || 0) / itemSize))

    // paddingTop comes from first and must not exceed the scrollTop assigned below
    const lead = position === 'center' ? Math.ceil(viewport / 2) : position === 'end' ? viewport : 0
    first.value = clamp(index - lead - buffer, 0, Math.max(0, items.value.length - 1))
    last.value = clamp(index - lead + viewport + buffer, first.value + 1, items.value.length)
    paddingTop.value = calculateOffset(first.value)
    paddingBottom.value = calculateOffset(items.value.length) - calculateOffset(last.value)

    scrollVelocity = 0
    lastScrollTime = 0
    targetScrollIndex = index
    targetScrollPosition = position

    nextTick(() => {
      const el = containerRef.value
      // Superseded by a later scrollToIndex
      if (!el || !~targetScrollIndex || targetScrollIndex !== index) return

      const top = calculateScrollTop(index, position)
      el.scrollTop = top
      // Resize-driven calculateVisibleItems reads lastScrollTop, not the DOM
      lastScrollTop = el.scrollTop

      if (index && el.scrollTop < top - 1 && el.scrollHeight > targetScrollHeight) {
        targetScrollHeight = el.scrollHeight
        IN_BROWSER && requestAnimationFrame(() => {
          if (targetScrollIndex === index) scrollToIndex(index, position)
        })
      } else {
        targetScrollIndex = -1
        targetScrollPosition = 'start'
        calculateVisibleItems()
      }
    })
  }

  const computedItems = computed(() => {
    return items.value.slice(first.value, last.value).map((item, index) => {
      const _index = index + first.value
      return {
        raw: item,
        index: _index,
        key: getPropertyFromItem(item, props.itemKey, _index),
      }
    })
  })

  watch(items, () => {
    const scrollTop = containerRef.value?.scrollTop ?? 0
    const viewStart = calculateIndex(scrollTop - markerOffset)
    const viewEnd = calculateIndex(scrollTop - markerOffset + viewportHeight.value)
    const previousKeys = sizeKeys
    const previousOffset = offsets[viewStart] ?? 0
    const knownSizes = new Map(previousKeys.map((key, index) => [key, sizes[index]]))

    sizeKeys = items.value.map(getSizeKey)
    sizes = sizeKeys.map(key => knownSizes.get(key) ?? null)
    offsets = Array.from({ length: items.value.length })
    heights = new Map()
    for (const size of sizes) {
      if (size) heights.set(size, (heights.get(size) ?? 0) + 1)
    }
    updateOffsets.immediate()

    // Native scroll anchoring is suppressed by paddingTop on an ancestor and missing in Safari < 27.
    // Assign an absolute scrollTop so it doesn't add up where native anchoring did apply (renderless)
    let anchor = scrollTop > markerOffset && !~targetScrollIndex ? sizeKeys.indexOf(previousKeys[viewStart]) : -1
    for (let index = viewStart; ~anchor && index <= Math.min(viewEnd, previousKeys.length - 1); index++) {
      if (sizeKeys[anchor + index - viewStart] !== previousKeys[index]) anchor = -1
    }
    if (~anchor) {
      const length = last.value - first.value
      first.value = clamp(first.value + anchor - viewStart, 0, Math.max(0, items.value.length - 1))
      last.value = clamp(first.value + length, first.value + 1, items.value.length)
      paddingTop.value = calculateOffset(first.value)
      paddingBottom.value = calculateOffset(items.value.length) - calculateOffset(last.value)
      anchorShift = (offsets[anchor] ?? 0) - previousOffset
      if (anchorShift) {
        nextTick(() => {
          if (!anchorShift || !containerRef.value) return
          containerRef.value.scrollTop = scrollTop + anchorShift
          lastScrollTop = containerRef.value.scrollTop
          anchorShift = 0
        })
      }
    }
    calculateVisibleItems()
  }, { deep: 1 })

  return {
    calculateVisibleItems,
    containerRef,
    markerRef,
    computedItems,
    paddingTop,
    paddingBottom,
    scrollToIndex,
    handleScroll,
    handleScrollend,
    handleItemResize,
  }
}

// https://gist.github.com/robertleeplummerjr/1cc657191d34ecd0a324
function binaryClosest (arr: ArrayLike<number>, val: number) {
  let high = arr.length - 1
  let low = 0
  let mid = 0
  let item = null
  let target = -1

  if (arr[high]! < val) {
    return high
  }

  while (low <= high) {
    mid = (low + high) >> 1
    item = arr[mid]!

    if (item > val) {
      high = mid - 1
    } else if (item < val) {
      target = mid
      low = mid + 1
    } else if (item === val) {
      return mid
    } else {
      return low
    }
  }

  return target
}
