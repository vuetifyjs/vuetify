// Composables
import { useRtl } from '@/composables/locale'
import { useProxiedModel } from '@/composables/proxiedModel'

// Utilities
import { computed, inject, onScopeDispose, provide, shallowRef, toRef } from 'vue'
import { clamp, isNumber, isString, propsFactory } from '@/util'

// Types
import type { InjectionKey, PropType, Ref } from 'vue'
import type { InternalDataTableHeader } from '../types'

export const DEFAULT_MIN_COLUMN_WIDTH = 40
export const KEYBOARD_RESIZE_STEP = 10
export const KEYBOARD_RESIZE_LARGE_STEP = 25

const UTILITY_COLUMN_KEYS = new Set([
  'data-table-select',
  'data-table-expand',
  'data-table-group',
])

export const makeDataTableResizableProps = propsFactory({
  resizableColumns: Boolean,
  columnWidths: {
    type: Object as PropType<Record<string, number>>,
    default: () => ({}),
  },
}, 'DataTable-resizable')

export type ResizableProps = {
  resizableColumns: boolean
  columnWidths: Record<string, number>
  'onUpdate:columnWidths': ((value: Record<string, number>) => void) | undefined
}

export type ResizableContext = {
  resizableColumns: Ref<boolean>
  columnWidths: Ref<Record<string, number>>
  activeColumn: Ref<string | null>
  isResizing: Ref<boolean>
  isColumnResizable: (column: InternalDataTableHeader) => boolean
  getColumnWidth: (column: InternalDataTableHeader) => number | string | undefined
  setColumnWidth: (column: InternalDataTableHeader, width: number) => void
  resetColumnWidth: (column: InternalDataTableHeader) => void
  resizeColumnBy: (column: InternalDataTableHeader, delta: number, element?: HTMLElement | null) => void
  startResize: (event: PointerEvent, column: InternalDataTableHeader, headerElement: HTMLElement | null) => void
  shouldSuppressClick: () => boolean
}

export const VDataTableResizableSymbol: InjectionKey<ResizableContext> = Symbol.for('vuetify:data-table-resizable')

export function parseColumnWidth (value: number | string | undefined): number | undefined {
  if (isNumber(value)) {
    return Number.isFinite(value) && value > 0 ? value : undefined
  }
  if (!isString(value)) return undefined

  const trimmed = value.trim()
  if (!/^\d+(?:\.\d+)?(?:px)?$/.test(trimmed)) return undefined

  const parsed = Number.parseFloat(trimmed)
  return Number.isFinite(parsed) && parsed > 0 ? parsed : undefined
}

export function clampColumnWidth (
  width: number,
  column: Pick<InternalDataTableHeader, 'minWidth' | 'maxWidth'>
): number {
  const min = parseColumnWidth(column.minWidth) ?? DEFAULT_MIN_COLUMN_WIDTH
  const parsedMax = parseColumnWidth(column.maxWidth)
  const max = parsedMax != null && parsedMax >= min
    ? parsedMax
    : parsedMax != null
      ? min
      : Infinity

  return Math.round(clamp(width, min, max))
}

export function isUtilityColumn (key: string | null): boolean {
  return key != null && UTILITY_COLUMN_KEYS.has(key)
}

export function isColumnResizableForState (
  resizableColumns: boolean,
  column: InternalDataTableHeader
): boolean {
  if (!resizableColumns || !column.key) return false
  if ((column.colspan ?? 1) > 1) return false
  if (column.resizable === false) return false
  if (isUtilityColumn(column.key)) return column.resizable === true
  return true
}

const noopFallback: ResizableContext = {
  resizableColumns: shallowRef(false),
  columnWidths: shallowRef({}),
  activeColumn: shallowRef(null),
  isResizing: shallowRef(false),
  isColumnResizable: () => false,
  getColumnWidth: column => column.width,
  setColumnWidth: () => {},
  resetColumnWidth: () => {},
  resizeColumnBy: () => {},
  startResize: () => {},
  shouldSuppressClick: () => false,
}

export function provideResizable (props: ResizableProps): ResizableContext {
  const { isRtl } = useRtl()
  const resizableColumns = toRef(() => props.resizableColumns)
  const columnWidths = useProxiedModel(props, 'columnWidths')
  const activeColumn = shallowRef<string | null>(null)
  const isResizing = computed(() => activeColumn.value !== null)

  let suppressNextClick = false
  let clickResetTimer: ReturnType<typeof setTimeout> | null = null
  let cleanupListeners: (() => void) | null = null

  function clearClickResetTimer () {
    if (clickResetTimer != null) {
      clearTimeout(clickResetTimer)
      clickResetTimer = null
    }
  }

  function scheduleClickSuppressionReset () {
    clearClickResetTimer()
    clickResetTimer = setTimeout(() => {
      suppressNextClick = false
      clickResetTimer = null
    }, 0)
  }

  function isColumnResizable (column: InternalDataTableHeader): boolean {
    return isColumnResizableForState(resizableColumns.value, column)
  }

  function getColumnWidth (column: InternalDataTableHeader): number | string | undefined {
    if (column.key && Object.hasOwn(columnWidths.value, column.key)) {
      const width = columnWidths.value[column.key]
      if (isNumber(width)) return width
    }
    return column.width
  }

  function setColumnWidth (column: InternalDataTableHeader, width: number) {
    if (!column.key) return
    const clamped = clampColumnWidth(width, column)
    if (columnWidths.value[column.key] === clamped) return

    columnWidths.value = {
      ...columnWidths.value,
      [column.key]: clamped,
    }
  }

  function resetColumnWidth (column: InternalDataTableHeader) {
    if (!column.key || !Object.hasOwn(columnWidths.value, column.key)) return

    const nextWidths = { ...columnWidths.value }
    delete nextWidths[column.key]
    columnWidths.value = nextWidths
  }

  function getCurrentNumericWidth (column: InternalDataTableHeader, element?: HTMLElement | null): number {
    if (column.key && isNumber(columnWidths.value[column.key])) {
      return columnWidths.value[column.key]
    }
    const configured = parseColumnWidth(column.width)
    if (configured != null) return configured

    const measured = element?.getBoundingClientRect().width
    if (measured != null && measured > 0) return Math.round(measured)

    return DEFAULT_MIN_COLUMN_WIDTH
  }

  function resizeColumnBy (column: InternalDataTableHeader, delta: number, element?: HTMLElement | null) {
    if (!isColumnResizable(column)) return
    const direction = isRtl.value ? -1 : 1
    const current = getCurrentNumericWidth(column, element)
    setColumnWidth(column, current + delta * direction)
  }

  function stopActiveResize () {
    cleanupListeners?.()
    cleanupListeners = null
    activeColumn.value = null
  }

  function startResize (event: PointerEvent, column: InternalDataTableHeader, headerElement: HTMLElement | null) {
    if (event.button !== 0 || !isColumnResizable(column) || !column.key) return

    event.preventDefault()
    event.stopPropagation()

    stopActiveResize()
    clearClickResetTimer()

    const columnKey = column.key
    const startX = event.clientX
    const measured = headerElement?.getBoundingClientRect().width
    const startWidth = measured != null && measured > 0
      ? Math.round(measured)
      : getCurrentNumericWidth(column, headerElement)
    const hadPreviousWidth = Object.hasOwn(columnWidths.value, columnKey)
    const previousWidth = columnWidths.value[columnKey]
    const direction = isRtl.value ? -1 : 1

    activeColumn.value = columnKey
    suppressNextClick = true

    function onPointerMove (moveEvent: PointerEvent) {
      const delta = (moveEvent.clientX - startX) * direction
      setColumnWidth(column, startWidth + delta)
    }

    function onPointerEnd () {
      stopActiveResize()
      scheduleClickSuppressionReset()
    }

    function onKeyDown (keyEvent: KeyboardEvent) {
      if (keyEvent.key !== 'Escape') return
      keyEvent.preventDefault()
      if (hadPreviousWidth && isNumber(previousWidth)) {
        setColumnWidth(column, previousWidth)
      } else {
        resetColumnWidth(column)
      }
      stopActiveResize()
      scheduleClickSuppressionReset()
    }

    window.addEventListener('pointermove', onPointerMove)
    window.addEventListener('pointerup', onPointerEnd)
    window.addEventListener('pointercancel', onPointerEnd)
    window.addEventListener('keydown', onKeyDown)

    cleanupListeners = () => {
      window.removeEventListener('pointermove', onPointerMove)
      window.removeEventListener('pointerup', onPointerEnd)
      window.removeEventListener('pointercancel', onPointerEnd)
      window.removeEventListener('keydown', onKeyDown)
    }
  }

  function shouldSuppressClick (): boolean {
    return isResizing.value || suppressNextClick
  }

  onScopeDispose(() => {
    stopActiveResize()
    clearClickResetTimer()
    suppressNextClick = false
  })

  const context: ResizableContext = {
    resizableColumns,
    columnWidths,
    activeColumn,
    isResizing,
    isColumnResizable,
    getColumnWidth,
    setColumnWidth,
    resetColumnWidth,
    resizeColumnBy,
    startResize,
    shouldSuppressClick,
  }

  provide(VDataTableResizableSymbol, context)

  return context
}

export function useResizable (): ResizableContext {
  return inject(VDataTableResizableSymbol, noopFallback)
}
