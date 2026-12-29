// Components
import { makeDataTableProps } from './VDataTable'
import { VDataTableHeaders } from './VDataTableHeaders'
import { VDataTableRow } from './VDataTableRow'
import { expansionNodes, getStripeClass, VDataTableRows } from './VDataTableRows'
import { VTable } from '@/components/VTable'
import { VVirtualScrollItem } from '@/components/VVirtualScroll/VVirtualScrollItem'

// Composables
import { provideExpanded } from './composables/expand'
import { createGroupBy, makeDataTableGroupProps, provideGroupBy, useGroupedItems, useOpenAllGroups } from './composables/group'
import { createHeaders } from './composables/headers'
import { useDataTableItems } from './composables/items'
import { useOptions } from './composables/options'
import { provideResizable } from './composables/resizable'
import { provideSelection } from './composables/select'
import { createSort, provideSort, useSortedItems } from './composables/sort'
import { provideDefaults } from '@/composables/defaults'
import { makeFilterProps, useFilter } from '@/composables/filter'
import { MaybeTransition } from '@/composables/transition'
import { makeVirtualProps, useVirtual } from '@/composables/virtual'

// Utilities
import { cloneVNode, computed, nextTick, shallowRef, toRaw, toRef, toRefs, watch } from 'vue'
import { convertToUnit, genericComponent, omit, pickWithRest, propsFactory, useRender } from '@/util'

// Types
import type { DeepReadonly } from 'vue'
import type { VDataTableVirtualSlotProps, VDataTableVirtualSlots } from './VDataTableVirtual.types'
import type { CellProps, DataTableHeader, RowProps } from '@/components/VDataTable/types'
import type { GenericProps, SelectItemKey } from '@/util'
import type { ItemType } from '@/util/shared.types'

export type { VDataTableVirtualSlots }

export const makeVDataTableVirtualProps = propsFactory({
  ...omit(makeDataTableProps(), ['hideDefaultFooter']),
  ...makeDataTableGroupProps(),
  ...makeVirtualProps(),
  ...makeFilterProps(),
}, 'VDataTableVirtual')

export const VDataTableVirtual = genericComponent<new <T extends readonly any[], V>(
  props: {
    items?: T
    itemValue?: SelectItemKey<ItemType<T>>
    rowProps?: RowProps<ItemType<T>>
    cellProps?: CellProps<ItemType<T>>
    itemSelectable?: SelectItemKey<ItemType<T>>
    headers?: DeepReadonly<DataTableHeader<ItemType<T>>[]>
    modelValue?: V
    'onUpdate:modelValue'?: (value: V) => void
  },
  slots: VDataTableVirtualSlots<ItemType<T>>,
) => GenericProps<typeof props, typeof slots>>()({
  name: 'VDataTableVirtual',

  props: makeVDataTableVirtualProps(),

  emits: {
    'update:modelValue': (value: any[]) => true,
    'update:sortBy': (value: any) => true,
    'update:options': (value: any) => true,
    'update:groupBy': (value: any) => true,
    'update:expanded': (value: any) => true,
    'update:opened': (value: string[]) => true,
    'update:columnWidths': (value: Record<string, number>) => true,
  },

  setup (props, { attrs, slots }) {
    const { groupBy, opened, openAll, groupKey } = createGroupBy(props)
    const { initialSortOrder, sortBy, multiSort, mustSort } = createSort(props)
    const { disableSort } = toRefs(props)

    const { columnWidths, isResizing } = provideResizable(props)

    const {
      columns,
      headers,
      filterFunctions,
      sortFunctions,
      sortRawFunctions,
    } = createHeaders(props, {
      groupBy,
      showSelect: toRef(() => props.showSelect),
      showExpand: toRef(() => props.showExpand),
      columnWidths,
    })
    const { items } = useDataTableItems(props, columns)

    const search = toRef(() => props.search)
    const { filteredItems, getMatches } = useFilter(props, items, search, {
      transform: item => item.columns,
      customKeyFilter: filterFunctions,
    })

    const { toggleSort } = provideSort({ initialSortOrder, sortBy, multiSort, mustSort })
    const {
      sortByWithGroups,
      opened: openedGroups,
      extractRows,
      isGroupOpen,
      toggleGroup,
    } = provideGroupBy({ groupBy, sortBy, disableSort, opened })

    const { sortedItems } = useSortedItems(props, filteredItems, sortByWithGroups, {
      transform: item => ({ ...item.raw, ...item.columns }),
      sortFunctions,
      sortRawFunctions,
    })
    useOpenAllGroups(openedGroups, openAll, sortedItems, groupBy, groupKey)
    const { flatItems } = useGroupedItems(sortedItems, groupBy, openedGroups, () => !!slots['group-summary'], isGroupOpen, groupKey)

    const allItems = computed(() => extractRows(flatItems.value))

    const { isSelected, select, selectAll, toggleSelect, someSelected, allSelected } = provideSelection(props, {
      allItems,
      currentPage: allItems,
    })
    const { expanded, isExpanded, toggleExpand } = provideExpanded(props)

    // Rows are recreated on every change, sizes need a key that survives it
    function getRowKey (item: typeof flatItems.value[number]) {
      return item.type === 'item'
        ? item.key ?? toRaw(item.raw)
        : `${item.type}:${item.id}`
    }

    const {
      containerRef,
      markerRef,
      paddingTop,
      paddingBottom,
      computedItems,
      handleItemResize,
      handleScroll,
      handleScrollend,
      calculateVisibleItems,
      scrollToIndex,
    } = useVirtual({
      get itemHeight () { return props.itemHeight },
      get height () { return props.height },
      get overscan () { return props.overscan },
      itemKey: getRowKey as SelectItemKey,
    }, flatItems)

    const rowIndexes = computed(() => {
      let rowIndex = 0
      return flatItems.value.map(item => item.type === 'item' ? rowIndex++ : -1)
    })

    const displayItems = computed(() =>
      computedItems.value
        .map(item => ({
          ...item.raw,
          virtualIndex: item.index,
          rowIndex: rowIndexes.value[item.index],
        }))
    )

    // one virtual size per index = item row + optional expanded rows, keyed by row so it survives item changes
    const rowHeights = new Map<unknown, number>()
    const expandedHeights = new Map<unknown, number[]>()

    function keyAt (index: number) {
      const item = flatItems.value[index]
      return item && getRowKey(item)
    }

    function updateSize (index: number) {
      const key = keyAt(index)
      const expanded = expandedHeights.get(key)?.reduce((sum, height) => sum + (height || 0), 0) ?? 0
      handleItemResize(index, (rowHeights.get(key) ?? 0) + expanded)
    }

    function setRowHeight (index: number, height: number) {
      rowHeights.set(keyAt(index), height)
      updateSize(index)
    }

    function setExpandedHeight (index: number, row: number, height: number) {
      const key = keyAt(index)
      const heights = expandedHeights.get(key) ?? []
      heights[row] = height
      expandedHeights.set(key, heights)
      updateSize(index)
    }

    function trimExpandedHeights (index: number, count: number) {
      const heights = expandedHeights.get(keyAt(index))
      if (!heights || heights.length <= count) return

      heights.length = count
      updateSize(index)
    }

    watch(expanded, () => {
      if (!slots['expanded-row']) return
      for (const key of [...expandedHeights.keys()]) {
        const index = flatItems.value.findIndex(item => getRowKey(item) === key)
        const item = flatItems.value[index]
        if (item?.type === 'item' && isExpanded(item)) continue
        expandedHeights.delete(key)
        if (~index) updateSize(index)
      }
    })

    watch(flatItems, items => {
      const keys = new Set(items.map(getRowKey))
      for (const heights of [rowHeights, expandedHeights]) {
        for (const key of heights.keys()) {
          if (!keys.has(key)) heights.delete(key)
        }
      }
    })

    useOptions({
      sortBy,
      page: shallowRef(1),
      itemsPerPage: shallowRef(-1),
      groupBy,
      search,
    })

    provideDefaults({
      VDataTableRows: {
        hideNoData: toRef(() => props.hideNoData),
        noDataText: toRef(() => props.noDataText),
        loading: toRef(() => props.loading),
        loadingText: toRef(() => props.loadingText),
      },
    })

    const slotProps = computed<VDataTableVirtualSlotProps<any>>(() => ({
      itemsLength: allItems.value.length,
      sortBy: sortBy.value,
      toggleSort,
      someSelected: someSelected.value,
      allSelected: allSelected.value,
      isSelected,
      select,
      selectAll,
      toggleSelect,
      isExpanded,
      toggleExpand,
      isGroupOpen,
      toggleGroup,
      items: allItems.value.map(item => item.raw),
      internalItems: allItems.value,
      groupedItems: flatItems.value,
      columns: columns.value,
      headers: headers.value,
    }))

    useRender(() => {
      const dataTableHeadersProps = VDataTableHeaders.filterProps(omit(props, ['multiSort']))
      const dataTableRowsProps = VDataTableRows.filterProps(props)
      const tableProps = VTable.filterProps(props)
      const [tableAttrs] = pickWithRest(attrs, [/^aria-label/])

      return (
        <VTable
          class={[
            'v-data-table',
            {
              'v-data-table--loading': props.loading,
              'v-data-table--resizable': props.resizableColumns,
              'v-data-table--resizing': isResizing.value,
            },
            props.class,
          ]}
          style={ props.style }
          { ...tableProps }
          fixedHeader={ props.fixedHeader || props.sticky }
        >
          {{
            top: () => slots.top?.(slotProps.value),
            wrapper: () => (
              <div
                ref={ containerRef }
                onScrollPassive={ handleScroll }
                onScrollend={ handleScrollend }
                class="v-table__wrapper"
                style={{
                  height: convertToUnit(props.height),
                }}
              >
                <table { ...tableAttrs }>
                  { slots.caption?.() }
                  { slots.colgroup?.(slotProps.value) }
                  { !props.hideDefaultHeader && (
                    <thead key="thead">
                      <VDataTableHeaders
                        { ...dataTableHeadersProps }
                        multiSort={ !!props.multiSort }
                        v-slots={ slots }
                      />
                    </thead>
                  )}
                  { slots.thead?.(slotProps.value) }
                  { !props.hideDefaultBody && (
                    <tbody key="tbody">
                      <tr ref={ markerRef } style={{ height: convertToUnit(paddingTop.value), border: 0 }}>
                        <td colspan={ columns.value.length } style={{ height: 0, border: 0 }}></td>
                      </tr>

                      { slots['body.prepend']?.(slotProps.value) }

                      <VDataTableRows
                        { ...attrs }
                        { ...dataTableRowsProps }
                        items={ displayItems.value }
                        getMatches={ getMatches }
                      >
                        {{
                          ...omit(slots, ['expanded', 'expanded-row']),
                          item: itemSlotProps => {
                            const { props: rowProps, ...itemSlot } = itemSlotProps
                            const index = itemSlotProps.internalItem.virtualIndex ?? itemSlotProps.internalItem.index
                            const itemExpanded = isExpanded(itemSlotProps.internalItem)
                            const stripe = getStripeClass(itemSlotProps.internalItem.rowIndex!)
                            const expandedRows = itemExpanded && slots['expanded-row']
                              ? expansionNodes(slots['expanded-row'](itemSlot), stripe)
                              : []

                            // rows that stay never resize, so a shrunk slot reports nothing
                            if (slots['expanded-row'] && (expandedHeights.get(index)?.length ?? 0) > expandedRows.length) {
                              nextTick(() => trimExpandedHeights(index, expandedRows.length))
                            }

                            return (
                              <>
                                <VVirtualScrollItem
                                  key={ index }
                                  renderless
                                  onUpdate:height={ height => setRowHeight(index, height) }
                                >
                                  { ({ itemRef }) => (
                                    slots.item?.({ ...itemSlotProps, itemRef }) ?? (
                                      <VDataTableRow
                                        { ...rowProps }
                                        ref={ itemRef }
                                        index={ itemSlotProps.index }
                                        getMatches={ getMatches }
                                        v-slots={ slots }
                                      />
                                    )
                                  )}
                                </VVirtualScrollItem>

                                { slots['expanded-row']
                                  ? expandedRows.map((node, row) => (
                                    <VVirtualScrollItem
                                      key={ `${index}-expanded-${row}` }
                                      renderless
                                      onUpdate:height={ height => setExpandedHeight(index, row, height) }
                                    >
                                      { ({ itemRef }) => cloneVNode(node, { ref: itemRef }, true) }
                                    </VVirtualScrollItem>
                                  ))
                                  : slots.expanded && (
                                    <VVirtualScrollItem
                                      key={ `${index}-expanded` }
                                      renderless
                                      onUpdate:height={ height => setExpandedHeight(index, 0, height) }
                                    >
                                      { ({ itemRef }) => (
                                        <tr class={['v-data-table__tr--expanded', stripe]} ref={ itemRef }>
                                          <td colspan={ columns.value.length }>
                                            { props.expandTransition
                                              ? (
                                                <MaybeTransition transition={ props.expandTransition }>
                                                  { itemExpanded
                                                    ? <div>{ slots.expanded!(itemSlot) }</div>
                                                    : null }
                                                </MaybeTransition>
                                              )
                                              // bypass <Transition> to avoid flash when expand-strategy=single
                                              : itemExpanded && <div>{ slots.expanded!(itemSlot) }</div>
                                            }
                                          </td>
                                        </tr>
                                      )}
                                    </VVirtualScrollItem>
                                  )
                                }
                              </>
                            )
                          },
                        }}
                      </VDataTableRows>

                      { slots['body.append']?.(slotProps.value) }

                      <tr style={{ height: convertToUnit(paddingBottom.value), border: 0 }}>
                        <td colspan={ columns.value.length } style={{ height: 0, border: 0 }}></td>
                      </tr>
                    </tbody>
                  )}
                  { slots.tbody?.(slotProps.value) }
                  { slots.tfoot?.(slotProps.value) }
                </table>
              </div>
            ),
            bottom: () => slots.bottom?.(slotProps.value),
          }}
        </VTable>
      )
    })

    return {
      calculateVisibleItems,
      scrollToIndex,
      sortedItems: computed(() => sortedItems.value.map(item => item.raw)),
    }
  },
})

export type VDataTableVirtual = InstanceType<typeof VDataTableVirtual>
