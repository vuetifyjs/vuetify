// Components
import { VTreeviewGroup } from './VTreeviewGroup'
import { makeVTreeviewItemProps, VTreeviewItem } from './VTreeviewItem'
import { VCheckboxBtn } from '@/components/VCheckbox'
import { VDivider } from '@/components/VDivider'
import { VListItemAction, VListSubheader } from '@/components/VList'

// Composables
import { VTreeviewSortableSymbol } from './shared'
import { useTreeviewKeyboard } from './useTreeviewKeyboard'
import { makeDensityProps } from '@/composables/density'
import { IconValue } from '@/composables/icons'

// Utilities
import { computed, inject, mergeProps, reactive, ref, toRaw } from 'vue'
import { genericComponent, getIndentLines, pick, propsFactory, renderSlot } from '@/util'

// Types
import type { PropType } from 'vue'
import type { VTreeviewChildrenSlots } from './VTreeviewChildren.types'
import type { InternalListItem } from '@/components/VList/VList'
import type { SelectStrategyProp } from '@/composables/nested/nested'
import type { SortableItemSlot } from '@/composables/sortable'
import type { GenericProps, IndentLinesVariant, IndentLineType } from '@/util'

export type { VTreeviewChildrenSlots }

export const makeVTreeviewChildrenProps = propsFactory({
  fluid: Boolean,
  disabled: Boolean,
  loadChildren: Function as PropType<(item: unknown) => Promise<void>>,
  loadingIcon: {
    type: String,
    default: '$loading',
  },
  items: Array as PropType<readonly InternalListItem[]>,
  openOnClick: {
    type: Boolean,
    default: undefined,
  },
  indeterminateIcon: {
    type: IconValue,
    default: '$checkboxIndeterminate',
  },
  falseIcon: IconValue,
  trueIcon: IconValue,
  returnObject: Boolean,
  activatable: Boolean,
  selectable: Boolean,
  selectedColor: String,
  selectStrategy: [String, Function, Object] as PropType<SelectStrategyProp>,
  index: Number,
  isLastGroup: Boolean,
  separateRoots: Boolean,
  parentIndentLines: Array as PropType<IndentLineType[]>,
  indentLinesVariant: String as PropType<IndentLinesVariant>,
  path: {
    type: Array as PropType<number[]>,
    default: () => [],
  },
  ...pick(makeVTreeviewItemProps(), ['hideActions']),
  ...makeDensityProps(),
}, 'VTreeviewChildren')

export const VTreeviewChildren = genericComponent<new <T extends InternalListItem>(
  props: {
    items?: readonly T[]
  },
  slots: VTreeviewChildrenSlots<T>
) => GenericProps<typeof props, typeof slots>>()({
  name: 'VTreeviewChildren',

  props: makeVTreeviewChildrenProps(),

  setup (props, { slots }) {
    const isLoading = reactive(new Set<unknown>())
    const sortable = inject(VTreeviewSortableSymbol, null)
    const activatorItems = ref<VTreeviewItem[]>([])

    const isClickOnOpen = computed(() => (
      !props.disabled && (
        props.openOnClick != null
          ? props.openOnClick
          : props.selectable && !props.activatable
      )))

    async function checkChildren (item: InternalListItem) {
      try {
        if (!props.items?.length || !props.loadChildren) return

        if (item?.children?.length === 0) {
          isLoading.add(item.value)
          await props.loadChildren(item.raw)
        }
      } finally {
        isLoading.delete(item.value)
      }
    }

    function selectItem (select: (value: boolean) => void, isSelected: boolean) {
      if (props.selectable) {
        select(isSelected)
      }
    }

    const { onKeydown } = useTreeviewKeyboard(props, checkChildren)

    function placeholder (keys: readonly unknown[], parent?: unknown) {
      const at = sortable?.placeholderIndex(keys, parent) ?? -1
      return at < 0 ? { at } : { at, node: <div key="sortable-placeholder" { ...sortable!.placeholderProps() } /> }
    }

    function renderItems () {
      const rendered = props.items?.map((item, index, items) => {
        const { children, props: itemProps } = item
        const loading = isLoading.has(item.value)
        const nextItemHasChildren = !!items.at(index + 1)?.children

        const depth = props.path?.length ?? 0
        const isLast = items.length - 1 === index
        const nodePositionProps = {
          index,
          depth,
          isFirst: index === 0,
          isLast,
          path: [...props.path, index],
        }

        const indentLines = getIndentLines({
          depth,
          isLast,
          isLastGroup: props.isLastGroup,
          leafLinks: !props.hideActions && !props.fluid,
          separateRoots: props.separateRoots,
          parentIndentLines: props.parentIndentLines,
          variant: props.indentLinesVariant,
        })

        const key = sortable?.keyOf(item.raw)
        const itemSortable = (sortable && {
          handleProps: sortable.handleProps(key),
          isDragging: sortable.isDragging(key),
          isPending: sortable.isPending(key),
          ...sortable.actions(key),
        }) as SortableItemSlot
        const treeItemProps = {
          ...(sortable ? mergeProps(itemProps, sortable.rowProps(key)) : itemProps) as InternalListItem['props'] & { disabled?: boolean },
          hideActions: props.hideActions,
          indentLines: children ? indentLines.node : indentLines.leaf,
          onKeydown: (e: KeyboardEvent) => onKeydown(e, item),
        }

        const slotsWithItem = {
          toggle: slots.toggle
            ? slotProps => slots.toggle?.({ ...slotProps, ...nodePositionProps, item: item.raw, internalItem: item, loading })
            : undefined,
          prepend: slotProps => (
            <>
              { props.selectable && (!children || (children && !['leaf', 'single-leaf'].includes(props.selectStrategy as string))) && (
                <VListItemAction start>
                  <VCheckboxBtn
                    key={ item.value }
                    aria-hidden="true"
                    tabindex={ -1 }
                    modelValue={ slotProps.isSelected }
                    disabled={ props.disabled || itemProps.disabled }
                    loading={ loading }
                    color={ props.selectedColor }
                    density={ props.density }
                    indeterminate={ slotProps.isIndeterminate }
                    indeterminateIcon={ props.indeterminateIcon }
                    falseIcon={ props.falseIcon }
                    trueIcon={ props.trueIcon }
                    onUpdate:modelValue={ v => selectItem(slotProps.select, v) }
                    onClick={ (e: PointerEvent) => e.stopPropagation() }
                  />
                </VListItemAction>
              )}

              { slots.prepend?.({ ...slotProps, ...nodePositionProps, item: item.raw, internalItem: item, sortable: itemSortable }) }
            </>
          ),
          append: slots.append
            ? slotProps => slots.append?.({
              ...slotProps,
              ...nodePositionProps,
              item: item.raw,
              internalItem: item,
              sortable: itemSortable,
            })
            : undefined,
          title: slots.title
            ? slotProps => slots.title?.({ ...slotProps, item: item.raw, internalItem: item, sortable: itemSortable })
            : undefined,
          subtitle: slots.subtitle
            ? slotProps => slots.subtitle?.({ ...slotProps, item: item.raw, internalItem: item, sortable: itemSortable })
            : undefined,
        } satisfies VTreeviewItem['$props']['$children']

        const treeviewGroupProps = VTreeviewGroup.filterProps(itemProps)
        const treeviewChildrenProps = VTreeviewChildren.filterProps({ ...props, ...nodePositionProps })

        const footerProps = {
          hideActions: props.hideActions,
          indentLines: indentLines.footer,
        }

        const empty = children && !children.length ? placeholder([], key) : null

        return children ? (
          <VTreeviewGroup
            { ...treeviewGroupProps }
            class={[treeviewGroupProps.class, { 'v-sortable-item--hidden': sortable?.isHidden(key) }]}
            value={ props.returnObject ? item.raw : treeviewGroupProps?.value }
            rawId={ treeviewGroupProps?.value }
          >
            {{
              activator: ({ props: activatorProps, isOpen }) => {
                const listItemProps = {
                  ...treeItemProps,
                  ...activatorProps,
                  value: treeItemProps?.value,
                  'aria-expanded': isOpen,
                  'aria-level': depth + 1,
                  'aria-posinset': index + 1,
                  'aria-setsize': items.length,
                  onToggleExpand: [() => checkChildren(item), activatorProps.onClick] as any,
                  onClick: props.disabled || treeItemProps.disabled
                    ? undefined
                    : isClickOnOpen.value
                      ? [() => checkChildren(item), activatorProps.onClick] as any
                      : () => selectItem(activatorItems.value[index]?.select, !activatorItems.value[index]?.isSelected),
                }

                return renderSlot(
                  slots.header,
                  { props: listItemProps, item: item.raw, internalItem: item, loading },
                  () => (
                    <VTreeviewItem
                      ref={ el => activatorItems.value[index] = el as VTreeviewItem }
                      { ...listItemProps }
                      hasCustomPrepend={ !!slots.prepend }
                      value={ props.returnObject ? item.raw : itemProps.value }
                      loading={ loading }
                      v-slots={ slotsWithItem }
                    />
                  )
                )
              },
              default: () => (
                <>
                  <VTreeviewChildren
                    { ...treeviewChildrenProps }
                    items={ children }
                    indentLinesVariant={ props.indentLinesVariant }
                    parentIndentLines={ indentLines.children }
                    isLastGroup={ nextItemHasChildren }
                    returnObject={ props.returnObject }
                    v-slots={ slots }
                  />
                  { empty?.node }
                  { slots.footer?.({ props: footerProps, item: item.raw, internalItem: item, loading }) }
                </>
              ),
            }}
          </VTreeviewGroup>
        ) : renderSlot(
          slots.item,
          { props: treeItemProps, item: item.raw, internalItem: item, ...nodePositionProps },
          () => {
            if (item.type === 'divider') {
              return renderSlot(
                slots.divider,
                { props: item.raw },
                () => <VDivider { ...item.props } />,
              )
            }
            if (item.type === 'subheader') {
              return renderSlot(
                slots.subheader,
                { props: item.raw },
                () => <VListSubheader { ...item.props } />,
              )
            }
            return (
              <VTreeviewItem
                { ...treeItemProps }
                hasCustomPrepend={ !!slots.prepend }
                aria-level={ depth + 1 }
                aria-posinset={ index + 1 }
                aria-setsize={ items.length }
                value={ props.returnObject ? toRaw(item.raw) : treeItemProps.value }
                v-slots={ slotsWithItem }
              />
            )
          })
      })
      if (!rendered || !sortable) return rendered
      const { at, node } = placeholder(props.items!.map(item => sortable.keyOf(item.raw)))
      if (node) rendered.splice(at, 0, node)
      return rendered
    }

    return () => slots.default?.() ?? renderItems()
  },
})
