// Composables
import { useProxiedModel } from '@/composables/proxiedModel'

// Utilities
import { computed, inject, provide, shallowRef, toRaw, toRef, toValue } from 'vue'
import { deepEqual, isObject, isPrimitive, propsFactory, wrapInArray } from '@/util'

// Types
import type { InjectionKey, MaybeRefOrGetter, PropType, Ref } from 'vue'
import type { Group, GroupSummary } from './group.types'
import type { DataTableItemProps } from './items'
import type { SelectableItem } from './select.types'
import type { EventProp, ValueComparator } from '@/util'

export type { SelectableItem }

export interface DataTableSelectStrategy {
  showSelectAll: boolean
  allSelected: (data: {
    allItems: SelectableItem[]
    filteredItems: SelectableItem[]
    currentPage: SelectableItem[]
  }) => SelectableItem[]
  select: (data: {
    items: SelectableItem[]
    value: boolean
    selected: Set<unknown>
  }) => Set<unknown>
  selectAll: (data: {
    value: boolean
    allItems: SelectableItem[]
    filteredItems: SelectableItem[]
    currentPage: SelectableItem[]
    selected: Set<unknown>
  }) => Set<unknown>
}

type SelectionProps = Pick<DataTableItemProps, 'itemValue'> & {
  modelValue: readonly any[]
  selectStrategy: 'single' | 'page' | 'filtered' | 'all'
  valueComparator?: ValueComparator
  'onUpdate:modelValue': EventProp<[any[]]> | undefined
}

const singleSelectStrategy: DataTableSelectStrategy = {
  showSelectAll: false,
  allSelected: () => [],
  select: ({ items, value }) => {
    return new Set(value ? [items[0]?.value] : [])
  },
  selectAll: ({ selected }) => selected,
}

const pageSelectStrategy: DataTableSelectStrategy = {
  showSelectAll: true,
  allSelected: ({ currentPage }) => currentPage,
  select: ({ items, value, selected }) => {
    for (const item of items) {
      if (value) selected.add(item.value)
      else selected.delete(item.value)
    }

    return selected
  },
  selectAll: ({ value, currentPage, selected }) => pageSelectStrategy.select({ items: currentPage, value, selected }),
}

const filteredSelectStrategy: DataTableSelectStrategy = {
  showSelectAll: true,
  allSelected: ({ filteredItems }) => filteredItems,
  select: pageSelectStrategy.select,
  selectAll: ({ value, filteredItems, selected }) => pageSelectStrategy.select({ items: filteredItems, value, selected }),
}

const allSelectStrategy: DataTableSelectStrategy = {
  showSelectAll: true,
  allSelected: ({ allItems }) => allItems,
  select: ({ items, value, selected }) => {
    for (const item of items) {
      if (value) selected.add(item.value)
      else selected.delete(item.value)
    }

    return selected
  },
  selectAll: ({ value, allItems }) => {
    return new Set(value ? allItems.map(item => item.value) : [])
  },
}

export const makeDataTableSelectProps = propsFactory({
  showSelect: Boolean,
  selectStrategy: {
    type: [String, Object] as PropType<'single' | 'page' | 'filtered' | 'all'>,
    default: 'page',
  },
  modelValue: {
    type: Array as PropType<readonly any[]>,
    default: () => ([]),
  },
  valueComparator: Function as PropType<ValueComparator>,
}, 'DataTable-select')

export const VDataTableSelectionSymbol: InjectionKey<ReturnType<typeof provideSelection>> = Symbol.for('vuetify:data-table-selection')

export function provideSelection (
  props: SelectionProps,
  { allItems, filteredItems = allItems, currentPage, displayedItems }: {
    allItems: Ref<SelectableItem[]>
    filteredItems?: MaybeRefOrGetter<readonly SelectableItem[]>
    currentPage: MaybeRefOrGetter<readonly SelectableItem[]>
    displayedItems: MaybeRefOrGetter<readonly (SelectableItem & { type: 'item' } | Group | GroupSummary)[]>
  }
) {
  const selected = useProxiedModel(props, 'modelValue', props.modelValue, v => {
    const customComparator = props.valueComparator
    if (customComparator) {
      return new Set(wrapInArray(v).map(v => {
        return allItems.value.find(item => customComparator(v, item.value))?.value ?? v
      }))
    }

    let itemValues: Map<unknown, unknown> | undefined
    const matched = new Set<unknown>()
    const copies = []

    for (const value of wrapInArray(v)) {
      if (isPrimitive(value)) {
        matched.add(value)
        continue
      }

      itemValues ??= new Map(allItems.value.map(item => [toRaw(item.value), item.value]))
      const itemValue = itemValues.get(toRaw(value))
      if (itemValue) matched.add(itemValue)
      else copies.push(value)
    }

    for (const copy of copies) {
      const original = allItems.value.find(item => !matched.has(item.value) && deepEqual(copy, item.value))
      matched.add(original ? original.value : copy)
    }

    return matched
  }, v => {
    return [...v.values()]
  })

  const allSelectable = computed(() => allItems.value.filter(item => item.selectable))
  const filteredSelectable = computed(() => toValue(filteredItems).filter(item => item.selectable))
  const currentPageSelectable = computed(() => toValue(currentPage).filter(item => item.selectable))

  const selectStrategy = computed(() => {
    if (isObject(props.selectStrategy)) return props.selectStrategy

    switch (props.selectStrategy) {
      case 'single': return singleSelectStrategy
      case 'filtered': return filteredSelectStrategy
      case 'all': return allSelectStrategy
      case 'page':
      default: return pageSelectStrategy
    }
  })

  const lastSelected = shallowRef<SelectableItem | null>(null)

  function isSelected (items: SelectableItem | SelectableItem[]) {
    return wrapInArray(items).every(item => selected.value.has(item.value))
  }

  function isSomeSelected (items: SelectableItem | SelectableItem[]) {
    return wrapInArray(items).some(item => selected.value.has(item.value))
  }

  function select (items: SelectableItem[], value: boolean) {
    const newSelected = selectStrategy.value.select({
      items,
      value,
      selected: new Set(selected.value),
    })

    selected.value = newSelected
  }

  function findRow (rows: SelectableItem[], { value }: SelectableItem) {
    const index = rows.findIndex(row => row.value === value)
    if (index >= 0) return index

    const isSame = props.valueComparator ?? deepEqual
    return rows.findIndex(row => isSame(value, row.value))
  }

  function toggleSelect (item: SelectableItem, _index?: number, event?: MouseEvent) {
    const value = !isSelected([item])

    if (props.selectStrategy !== 'single' && event?.shiftKey && lastSelected.value) {
      const rows = toValue(displayedItems).filter(row => row.type === 'item')
      const [start, end] = [findRow(rows, lastSelected.value), findRow(rows, item)].sort((a, b) => a - b)

      if (start >= 0) {
        select(rows.slice(start, end + 1).filter(row => row.selectable), value)
        return
      }
    }

    lastSelected.value = item
    select([item], value)
  }

  function selectAll (value: boolean) {
    const newSelected = selectStrategy.value.selectAll({
      value,
      allItems: allSelectable.value,
      filteredItems: filteredSelectable.value,
      currentPage: currentPageSelectable.value,
      selected: new Set(selected.value),
    })

    selected.value = newSelected
  }

  const someSelected = computed(() => selected.value.size > 0)
  const allSelected = computed(() => {
    const items = selectStrategy.value.allSelected({
      allItems: allSelectable.value,
      filteredItems: filteredSelectable.value,
      currentPage: currentPageSelectable.value,
    })
    return !!items.length && isSelected(items)
  })
  const showSelectAll = toRef(() => selectStrategy.value.showSelectAll)

  const data = {
    toggleSelect,
    select,
    selectAll,
    isSelected,
    isSomeSelected,
    someSelected,
    allSelected,
    showSelectAll,
    selectStrategy,
  }

  provide(VDataTableSelectionSymbol, data)

  return data
}

export function useSelection () {
  const data = inject(VDataTableSelectionSymbol)

  if (!data) throw new Error('Missing selection!')

  return data
}
