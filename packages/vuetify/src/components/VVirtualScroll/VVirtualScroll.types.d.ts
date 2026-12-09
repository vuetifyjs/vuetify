// Types
import type { Ref, StyleValue } from 'vue'
import type { SortableDropPosition, SortableItemSlot, SortableMove } from '@/composables/sortable/sortable.types'
import type { ScrollToPosition } from '@/composables/virtual.types'
import type { GenericProps, VuetifyComponent } from '@/util/defineComponent.types'
import type { SelectItemKey } from '@/util/shared.types'

export interface VVirtualScrollSlot<T> {
  item: T
  index: number
  sortable: SortableItemSlot
}

export interface VVirtualScrollProps {
  beforeMove?: (move: SortableMove<any>, items: any[]) => boolean | Promise<boolean>
  canDrop?: (move: SortableMove<any>) => boolean
  class?: any
  dropIndicatorSize?: number | string
  dropPosition?: SortableDropPosition
  group?: string
  height?: string | number
  itemHeight?: string | number | ((item: any, index: number) => number)
  itemKey?: SelectItemKey
  items?: readonly unknown[]
  itemTitle?: SelectItemKey
  maxDepth?: number | string
  maxHeight?: string | number
  maxWidth?: string | number
  minHeight?: string | number
  minWidth?: string | number
  overscan?: string | number
  renderless?: boolean
  sortable?: boolean | 'handle'
  style?: StyleValue
  width?: string | number
}

type VVirtualScrollDefaultKeys =
  | 'dropPosition'
  | 'itemHeight'
  | 'itemKey'
  | 'items'
  | 'itemTitle'
  | 'overscan'
  | 'renderless'
  | 'style'

export type VVirtualScrollEmits = {
  'update:items': (value: any[]) => true
  move: (move: SortableMove) => true
}

export declare const VVirtualScroll: VuetifyComponent<
  VVirtualScrollProps,
  VVirtualScrollDefaultKeys,
  VVirtualScrollEmits,
  new <T, Renderless extends boolean = false>(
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
  ) => GenericProps<typeof props, typeof slots>,
  { calculateVisibleItems: () => void, scrollToIndex: (index: number, position?: ScrollToPosition) => void }
>
export type VVirtualScroll = InstanceType<typeof VVirtualScroll>

export {}
