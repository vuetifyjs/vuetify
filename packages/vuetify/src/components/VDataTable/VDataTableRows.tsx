// Components
import { makeVDataTableGroupHeaderRowProps, VDataTableGroupHeaderRow } from './VDataTableGroupHeaderRow'
import { makeVDataTableRowProps, VDataTableRow } from './VDataTableRow'
import { VExpandTransition } from '@/components/transitions'

// Composables
import { useExpanded } from './composables/expand'
import { useGroupBy } from './composables/group'
import { useHeaders } from './composables/headers'
import { useSelection } from './composables/select'
import { makeDisplayProps, useDisplay } from '@/composables/display'
import { useLocale } from '@/composables/locale'
import { MaybeTransition } from '@/composables/transition'

// Utilities
import { cloneVNode, Fragment, isVNode, mergeProps } from 'vue'
import { genericComponent, getPrefixedEventHandlers, isFunction, pick, propsFactory, useRender } from '@/util'

// Types
import type { Component, PropType, TransitionProps, VNode, VNodeArrayChildren } from 'vue'
import type { Group, GroupSummary } from './composables/group'
import type { CellProps, DataTableItem, DataTableLoading, GroupHeaderSlot, GroupSummarySlot, ItemSlot, RowProps } from './types'
import type { VDataTableRowsSlots } from './VDataTableRows.types'
import type { GenericProps } from '@/util'

export type { VDataTableRowsSlots }

// rows in the expanded-row slot belong to the item above, so they share its stripe
export function expansionNodes (nodes: VNodeArrayChildren | undefined, stripe: string): VNode[] {
  return (nodes ?? []).flatMap(node =>
    Array.isArray(node) ? expansionNodes(node, stripe)
    : !isVNode(node) ? []
    : node.type === Fragment ? expansionNodes(node.children as VNodeArrayChildren, stripe)
    : typeof node.type === 'symbol' ? []
    : [cloneVNode(node, { class: `v-data-table__tr v-data-table__tr--expanded ${stripe}` })]
  )
}

export function getStripeClass (rowIndex: number) {
  return rowIndex % 2 ? 'v-data-table__tr--even' : 'v-data-table__tr--odd'
}

export const makeVDataTableRowsProps = propsFactory({
  color: String,
  loading: [Boolean, String, Object] as PropType<DataTableLoading>,
  loadingText: {
    type: String,
    default: '$vuetify.dataIterator.loadingText',
  },
  hideNoData: Boolean,
  items: {
    type: Array as PropType<readonly (DataTableItem | Group | GroupSummary)[]>,
    default: () => ([]),
  },
  noDataText: {
    type: String,
    default: '$vuetify.noDataText',
  },
  rowProps: [Object, Function] as PropType<RowProps<any>>,
  cellProps: [Object, Function] as PropType<CellProps<any>>,
  expandTransition: {
    type: null as unknown as PropType<null | string | boolean | TransitionProps & { component?: Component }>,
    default: () => ({ component: VExpandTransition }),
    validator: val => val !== true,
  },

  ...pick(makeVDataTableRowProps(), ['collapseIcon', 'expandIcon', 'density', 'getMatches']),
  ...pick(makeVDataTableGroupHeaderRowProps(), ['groupCollapseIcon', 'groupExpandIcon', 'density']),
  ...makeDisplayProps(),
}, 'VDataTableRows')

export const VDataTableRows = genericComponent<new <T>(
  props: {
    items?: readonly (DataTableItem<T> | Group<T> | GroupSummary<T>)[]
  },
  slots: VDataTableRowsSlots<T>,
) => GenericProps<typeof props, typeof slots>>()({
  name: 'VDataTableRows',

  inheritAttrs: false,

  props: makeVDataTableRowsProps(),

  setup (props, { attrs, slots }) {
    const { columns } = useHeaders()
    const { expandOnClick, toggleExpand, isExpanded } = useExpanded()
    const { isSelected, toggleSelect } = useSelection()
    const { toggleGroup, isGroupOpen } = useGroupBy()
    const { t } = useLocale()
    const { mobile } = useDisplay(props)

    useRender(() => {
      const groupHeaderRowProps = pick(props, ['groupCollapseIcon', 'groupExpandIcon', 'density'])

      if (props.loading && (!props.items.length || slots.loading)) {
        return (
          <tr
            class="v-data-table-rows-loading"
            key="loading"
          >
            <td colspan={ columns.value.length }>
              { slots.loading?.() ?? t(props.loadingText) }
            </td>
          </tr>
        )
      }

      if (!props.loading && !props.items.length && !props.hideNoData) {
        return (
          <tr
            class="v-data-table-rows-no-data"
            key="no-data"
          >
            <td colspan={ columns.value.length }>
              { slots['no-data']?.() ?? t(props.noDataText) }
            </td>
          </tr>
        )
      }

      let rowIndex = 0

      return (
        <>
          { props.items.map((item, index) => {
            if (item.type === 'group') {
              const slotProps = {
                index,
                item,
                columns: columns.value,
                isExpanded,
                toggleExpand,
                isSelected,
                toggleSelect,
                toggleGroup,
                isGroupOpen,
              } satisfies GroupHeaderSlot

              return slots['group-header'] ? slots['group-header'](slotProps) : (
                <VDataTableGroupHeaderRow
                  key={ `group-header_${item.id}` }
                  item={ item }
                  { ...getPrefixedEventHandlers(attrs, ':groupHeader', () => slotProps) }
                  { ...groupHeaderRowProps }
                  v-slots={ slots }
                />
              )
            }

            if (item.type === 'group-summary') {
              const slotProps = {
                index,
                item,
                columns: columns.value,
                toggleGroup,
              } satisfies GroupSummarySlot

              return slots['group-summary']?.(slotProps) ?? ''
            }

            const stripe = getStripeClass(item.rowIndex ?? rowIndex++)

            const slotProps = {
              index: item.virtualIndex ?? index,
              item: item.raw,
              internalItem: item,
              columns: columns.value,
              isExpanded,
              toggleExpand,
              isSelected,
              toggleSelect,
            } satisfies ItemSlot<any>

            const itemSlotProps = {
              ...slotProps,
              props: mergeProps(
                {
                  key: `item_${item.key ?? item.index}`,
                  class: stripe,
                  onClick: expandOnClick.value ? () => {
                    toggleExpand(item)
                  } : undefined,
                  index,
                  item,
                  color: props.color,
                  cellProps: props.cellProps,
                  collapseIcon: props.collapseIcon,
                  expandIcon: props.expandIcon,
                  density: props.density,
                  mobile: mobile.value,
                  getMatches: props.getMatches,
                },
                getPrefixedEventHandlers(attrs, ':row', () => slotProps),
                isFunction(props.rowProps)
                  ? props.rowProps({
                    item: slotProps.item,
                    index: slotProps.index,
                    internalItem: slotProps.internalItem,
                    isExpanded: slotProps.isExpanded,
                    isSelected: slotProps.isSelected,
                  })
                  : props.rowProps,
              ),
            }

            return (
              <Fragment key={ itemSlotProps.props.key as string }>
                { slots.item ? slots.item(itemSlotProps) : (
                  <VDataTableRow
                    { ...itemSlotProps.props }
                    v-slots={ slots }
                  />
                )}

                { slots['expanded-row']
                  ? isExpanded(item) && expansionNodes(slots['expanded-row'](slotProps), stripe)
                  : slots.expanded && (
                    <tr class={['v-data-table__tr--expanded', stripe]}>
                      <td colspan={ columns.value.length }>
                        { props.expandTransition
                          ? (
                            <MaybeTransition transition={ props.expandTransition }>
                              { isExpanded(item)
                                ? <div>{ slots.expanded(slotProps) }</div>
                                : null }
                            </MaybeTransition>
                          )
                          // bypass <Transition> to avoid flash when expand-strategy=single
                          : isExpanded(item) && <div>{ slots.expanded(slotProps) }</div>
                        }
                      </td>
                    </tr>
                  )
                }
              </Fragment>
            )
          })}
        </>
      )
    })

    return {}
  },
})

export type VDataTableRows = InstanceType<typeof VDataTableRows>
