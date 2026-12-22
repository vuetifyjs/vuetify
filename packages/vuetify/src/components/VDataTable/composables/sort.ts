// Composables
import { useLocale } from '@/composables/locale'
import { useProxiedModel } from '@/composables/proxiedModel'

// Utilities
import { computed, inject, provide, toRef } from 'vue'
import { getObjectValueByPath, isEmpty, isObject, propsFactory } from '@/util'

// Types
import type { InjectionKey, PropType, Ref } from 'vue'
import type { MultiSortMode, MultiSortProps, SortItem } from './sort.types'
import type { DataTableCompareFunction, InternalDataTableHeader } from '../types'
import type { InternalItem } from '@/composables/filter'

export type { MultiSortMode, MultiSortProps, SortItem }

export const makeDataTableSortProps = propsFactory({
  initialSortOrder: {
    type: String as PropType<'asc' | 'desc'>,
    default: 'asc',
    validator: (v: any) => !v || ['asc', 'desc'].includes(v),
  },
  sortBy: {
    type: Array as PropType<readonly SortItem[]>,
    default: () => ([]),
  },
  customKeySort: Object as PropType<Record<string, DataTableCompareFunction>>,
  multiSort: {
    type: [Boolean, Object] as PropType<boolean | MultiSortProps>,
    default: false,
  },
  mustSort: Boolean,
}, 'DataTable-sort')

const VDataTableSortSymbol: InjectionKey<{
  sortBy: Ref<readonly SortItem[]>
  toggleSort: (column: InternalDataTableHeader, event?: KeyboardEvent | PointerEvent, mandatory?: boolean) => void
  isSorted: (column: InternalDataTableHeader) => boolean
}> = Symbol.for('vuetify:data-table-sort')

type SortProps = {
  initialSortOrder: 'asc' | 'desc'
  sortBy: readonly SortItem[]
  'onUpdate:sortBy': ((value: any) => void) | undefined
  multiSort: boolean | MultiSortProps
  mustSort: boolean
}

export function createSort (props: SortProps) {
  const initialSortOrder = toRef(() => props.initialSortOrder)
  const sortBy = useProxiedModel(props, 'sortBy')
  const mustSort = toRef(() => props.mustSort)
  const multiSort = toRef(() => props.multiSort)
  return { initialSortOrder, sortBy, multiSort, mustSort }
}

function resolveMultiSort (
  multiSort: boolean | MultiSortProps,
  event?: KeyboardEvent | PointerEvent
): {
  active: boolean
  mode?: MultiSortMode
} {
  if (!isObject(multiSort)) {
    return { active: !!multiSort }
  }

  const { key, mode, modifier } = multiSort
  const reverseMode = (modifier === 'alt' && event?.altKey) ||
    (modifier === 'shift' && event?.shiftKey)

  return {
    active: !key || event?.ctrlKey || event?.metaKey || false,
    mode: reverseMode ? (mode === 'append' ? 'prepend' : 'append') : mode,
  }
}

export function provideSort (options: {
  initialSortOrder: Ref<'asc' | 'desc'>
  sortBy: Ref<readonly SortItem[]>
  multiSort: Ref<boolean | MultiSortProps>
  mustSort: Ref<boolean>
  page?: Ref<number>
}) {
  const { initialSortOrder, sortBy, mustSort, multiSort, page } = options

  const toggleSort = (column: InternalDataTableHeader, event?: KeyboardEvent | PointerEvent, mandatory = false) => {
    if (column.key == null) return

    let newSortBy = sortBy.value.map(x => ({ ...x })) ?? []
    const item = newSortBy.find(x => x.key === column.key)

    const initialOrder = column.initialSortOrder ?? initialSortOrder.value
    const secondaryOrder = initialOrder === 'desc' ? 'asc' : 'desc'
    if (!item) {
      const { active, mode } = resolveMultiSort(multiSort.value, event)
      if (active) {
        if (mode === 'prepend') {
          newSortBy.unshift({ key: column.key, order: initialOrder })
        } else {
          newSortBy.push({ key: column.key, order: initialOrder })
        }
      } else {
        newSortBy = [{ key: column.key, order: initialOrder }]
      }
    } else if (item.order === secondaryOrder) {
      if (mandatory || (mustSort.value && newSortBy.length === 1)) {
        item.order = initialOrder
      } else {
        newSortBy = newSortBy.filter(x => x.key !== column.key)
      }
    } else {
      item.order = secondaryOrder
    }

    sortBy.value = newSortBy
    if (page) page.value = 1
  }

  function isSorted (column: InternalDataTableHeader) {
    return !!sortBy.value.find(item => item.key === column.key)
  }

  const data = { sortBy, toggleSort, isSorted }

  provide(VDataTableSortSymbol, data)

  return data
}

export function useSort () {
  const data = inject(VDataTableSortSymbol)

  if (!data) throw new Error('Missing sort!')

  return data
}

// TODO: abstract into project composable
export function useSortedItems<T extends InternalItem> (
  props: {
    customKeySort: Record<string, DataTableCompareFunction> | undefined
  },
  items: Ref<T[]>,
  sortBy: Ref<readonly SortItem[]>,
  options?: {
    transform?: (item: T) => {}
    sortFunctions?: Ref<Record<string, DataTableCompareFunction> | undefined>
    sortRawFunctions?: Ref<Record<string, DataTableCompareFunction> | undefined>
  },
) {
  const locale = useLocale()
  const sortedItems = computed(() => {
    if (!sortBy.value.length) return items.value

    return sortItems(items.value, sortBy.value, locale.current.value, {
      transform: options?.transform,
      sortFunctions: {
        ...props.customKeySort,
        ...options?.sortFunctions?.value,
      },
      sortRawFunctions: options?.sortRawFunctions?.value,
    })
  })

  return { sortedItems }
}

type SortText = { text: unknown, empty: boolean, number: number }
type SortKey = { value: unknown, text?: SortText, time?: SortText }

function getSortKey (row: { transformed: unknown, keys: SortKey[] }, index: number, path: string) {
  return row.keys[index] ??= { value: getObjectValueByPath(row.transformed, path) }
}

function toSortText (value: any): SortText {
  const text = value != null ? value.toString().toLocaleLowerCase() : value
  return { text, empty: isEmpty(text), number: Number(text) }
}

function getSortText (key: SortKey, asTime: boolean) {
  return asTime
    ? key.time ??= toSortText((key.value as Date).getTime())
    : key.text ??= toSortText(key.value)
}

export function sortItems<T extends InternalItem> (
  items: T[],
  sortByItems: readonly SortItem[],
  locale: string,
  options?: {
    transform?: (item: T) => Record<string, any>
    sortFunctions?: Record<string, DataTableCompareFunction>
    sortRawFunctions?: Record<string, DataTableCompareFunction>
  },
): T[] {
  const stringCollator = new Intl.Collator(locale, { sensitivity: 'accent', usage: 'sort' })
  // sortByItems can be a reactive proxy, read it once instead of on every comparison
  const sortBy = sortByItems.map(({ key, order }) => ({ key, order: order ?? 'asc' }))

  const decoratedItems = items.map(item => ({
    item,
    transformed: options?.transform ? options.transform(item) : item,
    keys: [] as SortKey[],
  }))

  return decoratedItems.sort((a, b) => {
    for (let i = 0; i < sortBy.length; i++) {
      let hasCustomResult = false
      const { key, order } = sortBy[i]

      if (order === false) continue

      const first = order === 'desc' ? b : a
      const second = order === 'desc' ? a : b

      if (options?.sortRawFunctions?.[key]) {
        const customResult = options.sortRawFunctions[key](first.item.raw, second.item.raw)

        if (customResult == null) continue
        hasCustomResult = true
        if (customResult) return customResult
      }

      const keyA = getSortKey(first, i, key)
      const keyB = getSortKey(second, i, key)

      if (options?.sortFunctions?.[key]) {
        const customResult = options.sortFunctions[key](keyA.value, keyB.value)

        if (customResult == null) continue
        hasCustomResult = true
        if (customResult) return customResult
      }

      if (hasCustomResult) continue

      // Dates should be compared numerically
      const asTime = keyA.value instanceof Date && keyB.value instanceof Date
      const sortA = getSortText(keyA, asTime)
      const sortB = getSortText(keyB, asTime)

      if (sortA.text !== sortB.text) {
        if (sortA.empty && sortB.empty) continue
        if (sortA.empty) return -1
        if (sortB.empty) return 1
        const result = !isNaN(sortA.number) && !isNaN(sortB.number)
          ? sortA.number - sortB.number
          : stringCollator.compare(sortA.text as string, sortB.text as string)
        if (result) return result
      }
    }

    return 0
  }).map(({ item }) => item)
}
