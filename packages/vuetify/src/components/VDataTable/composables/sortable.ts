// Composables
import { fieldAccess, makeSortableProps, useSortable } from '@/composables/sortable'

// Utilities
import { mergeProps, provide } from 'vue'
import { getObjectValueByPath, getPropertyFromItem, isFunction, omit, propsFactory } from '@/util'

// Types
import type { InjectionKey, PropType, Ref } from 'vue'
import type { InternalDataTableHeader, RowProps } from '../types'
import type { SortableItemSlot, SortableMove, SortableProps } from '@/composables/sortable'
import type { SelectItemKey } from '@/util'

export const VDataTableSortableSymbol: InjectionKey<{
  slot: (item: unknown) => SortableItemSlot
  placeholderIndex: (items: readonly unknown[]) => number
  placeholderProps: () => Record<string, unknown>
}> = Symbol.for('vuetify:data-table-sortable')

export const makeDataTableSortableProps = propsFactory({
  reorderRows: [Boolean, String] as PropType<boolean | 'handle'>,
  ...omit(makeSortableProps(), ['sortable', 'dropPosition', 'maxDepth']),
}, 'DataTable-sortable')

interface DataTableSortableProps extends Pick<SortableProps, 'group' | 'canDrop' | 'beforeMove' | 'dropIndicator' | 'dropIndicatorSize'> {
  reorderRows: boolean | 'handle' | undefined
  itemValue: SelectItemKey
  rowProps: RowProps<any> | undefined
}

export function useDataTableSortable (
  props: DataTableSortableProps,
  options: {
    items: () => readonly any[]
    update: (items: any[], move: SortableMove) => void
    el: () => HTMLElement | undefined
    columns: Ref<InternalDataTableHeader[]>
    selected: () => readonly unknown[]
    disabled: () => boolean
  },
) {
  function keyOf (item: unknown) {
    return getPropertyFromItem(item, props.itemValue, item)
  }

  function title (item: unknown) {
    const column = options.columns.value.find(column => column.key && !column.key.startsWith('data-table-'))
    return String((column?.key && getObjectValueByPath(item, column.key)) ?? keyOf(item))
  }

  const sortable = useSortable({
    get sortable () { return props.reorderRows },
    get group () { return props.group },
    get canDrop () { return props.canDrop },
    get beforeMove () { return props.beforeMove },
    get dropIndicator () { return props.dropIndicator },
    get dropIndicatorSize () { return props.dropIndicatorSize },
    dropPosition: 'between',
    maxDepth: undefined,
  }, {
    items: options.items,
    access: fieldAccess(keyOf, null),
    title,
    update: options.update,
    el: options.el,
    selections: () => [new Set(options.selected().map(keyOf))],
    disabled: options.disabled,
  })

  provide(VDataTableSortableSymbol, {
    slot: item => {
      const key = keyOf(item)
      return {
        handleProps: sortable.handleProps(key),
        isDragging: sortable.isDragging(key),
        isPending: sortable.isPending(key),
        ...sortable.actions(key),
      }
    },
    placeholderIndex: items => sortable.placeholderIndex(items.map(keyOf)),
    placeholderProps: sortable.placeholderProps,
  })

  const rowProps: RowProps<any> = data => mergeProps(
    (isFunction(props.rowProps) ? props.rowProps(data) : props.rowProps) ?? {},
    sortable.rowProps(keyOf(data.item)),
  )

  return {
    displayItems: sortable.displayItems,
    containerProps: sortable.containerProps,
    rowProps,
  }
}
