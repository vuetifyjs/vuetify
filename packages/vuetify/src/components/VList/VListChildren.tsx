// Components
import { VListGroup } from './VListGroup'
import { VListItem } from './VListItem'
import { VListSubheader } from './VListSubheader'
import { VDivider } from '@/components/VDivider'

// Utilities
import { inject, mergeProps } from 'vue'
import { createList, VListSortableSymbol } from './list'
import { genericComponent, propsFactory } from '@/util'

// Types
import type { PropType } from 'vue'
import type { InternalListItem, VListChildrenSlots } from './VList.types'
import type { SortableItemSlot } from '@/composables/sortable'
import type { GenericProps } from '@/util'

export type { VListChildrenSlots }

export const makeVListChildrenProps = propsFactory({
  items: Array as PropType<readonly InternalListItem[]>,
  returnObject: Boolean,
}, 'VListChildren')

export const VListChildren = genericComponent<new <T extends InternalListItem>(
  props: {
    items?: readonly T[]
    returnObject?: boolean
  },
  slots: VListChildrenSlots<T>
) => GenericProps<typeof props, typeof slots>>()({
  name: 'VListChildren',

  props: makeVListChildrenProps(),

  setup (props, { slots }) {
    createList()
    const sortable = inject(VListSortableSymbol, null)

    function placeholder (keys: readonly unknown[], parent?: unknown) {
      const at = sortable?.placeholderIndex(keys, parent) ?? -1
      return at < 0 ? { at } : { at, node: <div key="sortable-placeholder" { ...sortable!.placeholderProps() } /> }
    }

    function renderItems () {
      const rendered = props.items?.map(({ children, props: baseProps, type, raw: item }, index) => {
        if (type === 'divider') {
          return slots.divider?.({ props: baseProps }) ?? (
            <VDivider { ...baseProps } />
          )
        }

        if (type === 'subheader') {
          return slots.subheader?.({ props: baseProps }) ?? (
            <VListSubheader { ...baseProps } />
          )
        }

        const key = sortable?.keyOf(item)
        const itemProps = sortable ? mergeProps(baseProps, sortable.rowProps(key)) as typeof baseProps : baseProps
        const itemSortable = (sortable && {
          handleProps: sortable.handleProps(key),
          isDragging: sortable.isDragging(key),
          isPending: sortable.isPending(key),
          ...sortable.actions(key),
        }) as SortableItemSlot

        const slotsWithItem = {
          subtitle: slots.subtitle ? (slotProps: any) => slots.subtitle?.({ ...slotProps, item, sortable: itemSortable }) : undefined,
          prepend: slots.prepend ? (slotProps: any) => slots.prepend?.({ ...slotProps, item, sortable: itemSortable }) : undefined,
          append: slots.append ? (slotProps: any) => slots.append?.({ ...slotProps, item, sortable: itemSortable }) : undefined,
          title: slots.title ? (slotProps: any) => slots.title?.({ ...slotProps, item, sortable: itemSortable }) : undefined,
        }

        const listGroupProps = VListGroup.filterProps(itemProps)
        const empty = children && !children.length ? placeholder([], key) : null

        return children ? (
          <VListGroup
            { ...listGroupProps }
            class={[listGroupProps.class, { 'v-sortable-item--hidden': sortable?.isHidden(key) }]}
            value={ props.returnObject ? item : itemProps?.value }
            rawId={ itemProps?.value }
          >
            {{
              activator: ({ props: activatorProps }) => {
                const listItemProps = mergeProps(
                  itemProps,
                  activatorProps,
                  { value: props.returnObject ? item : itemProps.value }
                ) as typeof itemProps

                return slots.header
                  ? slots.header({ props: listItemProps })
                  : (
                    <VListItem { ...listItemProps } index={ index } v-slots={ slotsWithItem } />
                  )
              },
              default: () => (
                <>
                  <VListChildren
                    items={ children }
                    returnObject={ props.returnObject }
                    v-slots={ slots }
                  />
                  { empty?.node }
                </>
              ),
            }}
          </VListGroup>
        ) : (
          slots.item ? slots.item({ props: { ...itemProps, index } }) : (
            <VListItem
              { ...itemProps }
              index={ index }
              value={ props.returnObject ? item : itemProps.value }
              v-slots={ slotsWithItem }
            />
          )
        )
      })
      if (!rendered || !sortable) return rendered
      const { at, node } = placeholder(props.items!.map(item => sortable.keyOf(item.raw)))
      if (node) rendered.splice(at, 0, node)
      return rendered
    }

    return () => slots.default?.() ?? renderItems()
  },
})
