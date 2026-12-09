// Styles
import './VVirtualScroll.sass'

// Components
import { VVirtualScrollItem } from './VVirtualScrollItem'

// Composables
import { makeComponentProps } from '@/composables/component'
import { makeDimensionProps, useDimension } from '@/composables/dimensions'
import { useProxiedModel } from '@/composables/proxiedModel'
import { fieldAccess, makeSortableProps, useSortable } from '@/composables/sortable'
import { useToggleScope } from '@/composables/toggleScope'
import { makeVirtualProps, useVirtual } from '@/composables/virtual'

// Utilities
import { mergeProps, onMounted, onScopeDispose, toRef } from 'vue'
import {
  convertToUnit,
  genericComponent,
  getCurrentInstance,
  getPropertyFromItem,
  getScrollParent,
  IN_BROWSER,
  omit,
  propsFactory,
  useRender,
} from '@/util'

// Types
import type { PropType, Ref } from 'vue'
import type { VVirtualScrollSlot } from './VVirtualScroll.types'
import type { SortableMove } from '@/composables/sortable'
import type { GenericProps, SelectItemKey } from '@/util'

export type { VVirtualScrollSlot }

export const makeVVirtualScrollProps = propsFactory({
  items: {
    type: Array as PropType<readonly unknown[]>,
    default: () => ([]),
  },
  renderless: Boolean,
  itemTitle: {
    type: [String, Array, Function] as PropType<SelectItemKey>,
    default: 'title',
  },

  ...omit(makeSortableProps(), ['dropIndicator']),
  ...makeVirtualProps(),
  ...makeComponentProps(),
  ...makeDimensionProps(),
}, 'VVirtualScroll')

export const VVirtualScroll = genericComponent<new <T, Renderless extends boolean = false>(
  props: {
    items?: readonly T[]
    renderless?: Renderless
    'onUpdate:items'?: (value: T[]) => void
    onMove?: (move: SortableMove<T>) => void
  },
  slots: {
    default: VVirtualScrollSlot<T> & (Renderless extends true ? {
      itemRef: Ref<HTMLElement | undefined>
    } : {})
  }
) => GenericProps<typeof props, typeof slots>>()({
  name: 'VVirtualScroll',

  props: makeVVirtualScrollProps(),

  emits: {
    'update:items': (value: any[]) => true,
    move: (move: SortableMove) => true,
  },

  setup (props, { slots, emit }) {
    const vm = getCurrentInstance('VVirtualScroll')
    const { dimensionStyles } = useDimension(props)
    const itemsModel = useProxiedModel(props, 'items')
    let scrollTo = (index: number) => {}
    const sortable = useSortable(props, {
      // The model lags props by a tick; components that read items synchronously (VAutocomplete) need props
      items: () => props.sortable ? itemsModel.value : props.items,
      access: fieldAccess(item => keyOf(item), null),
      title: item => String(getPropertyFromItem(item, props.itemTitle, item) ?? ''),
      update: (items, change) => {
        itemsModel.value = items
        emit('move', change)
      },
      el: () => props.renderless ? undefined : vm.vnode.el as HTMLElement,
      scrollTo: index => scrollTo(index),
    })
    const {
      calculateVisibleItems,
      containerRef,
      markerRef,
      handleScroll,
      handleScrollend,
      handleItemResize,
      scrollToIndex,
      paddingTop,
      paddingBottom,
      computedItems,
    } = useVirtual(props, toRef(() => sortable.displayItems.value))
    scrollTo = scrollToIndex

    function keyOf (item: unknown) {
      return props.itemKey == null ? item : getPropertyFromItem(item, props.itemKey, item)
    }

    useToggleScope(() => props.renderless, () => {
      function handleListeners (add = false) {
        const method = add ? 'addEventListener' : 'removeEventListener'

        if (!IN_BROWSER) return

        if (containerRef.value === document.documentElement) {
          document[method]('scroll', handleScroll, { passive: true })
          document[method]('scrollend', handleScrollend)
        } else {
          containerRef.value?.[method]('scroll', handleScroll, { passive: true })
          containerRef.value?.[method]('scrollend', handleScrollend)
        }
      }

      onMounted(() => {
        containerRef.value = getScrollParent(vm.vnode.el as HTMLElement, true)
        handleListeners(true)
      })
      onScopeDispose(handleListeners)
    })

    useRender(() => {
      const children = computedItems.value.map(item => {
        const key = keyOf(item.raw)
        return (
          <VVirtualScrollItem
            key={ item.key }
            renderless={ props.renderless }
            onUpdate:height={ height => handleItemResize(item.index, height) }
            { ...mergeProps(sortable.rowProps(key)) }
          >
            { slotProps => slots.default?.({
              item: item.raw,
              index: item.index,
              sortable: {
                handleProps: sortable.handleProps(key),
                isDragging: sortable.isDragging(key),
                isPending: sortable.isPending(key),
                ...sortable.actions(key),
              },
              ...slotProps,
            })}
          </VVirtualScrollItem>
        )
      })

      return props.renderless ? (
        <>
          <div ref={ markerRef } class="v-virtual-scroll__spacer" style={{ paddingTop: convertToUnit(paddingTop.value) }} />
          { children }
          <div class="v-virtual-scroll__spacer" style={{ paddingBottom: convertToUnit(paddingBottom.value) }} />
        </>
      ) : (
        <div
          ref={ containerRef }
          { ...sortable.containerProps.value }
          class={[
            'v-virtual-scroll',
            sortable.containerProps.value.class,
            props.class,
          ]}
          onScrollPassive={ handleScroll }
          onScrollend={ handleScrollend }
          style={[
            dimensionStyles.value,
            props.style,
          ]}
        >
          <div
            ref={ markerRef }
            class="v-virtual-scroll__container"
            style={{
              paddingTop: convertToUnit(paddingTop.value),
              paddingBottom: convertToUnit(paddingBottom.value),
            }}
          >
            { children }
          </div>
        </div>
      )
    })

    return {
      calculateVisibleItems,
      scrollToIndex,
    }
  },
})

export type VVirtualScroll = InstanceType<typeof VVirtualScroll>
