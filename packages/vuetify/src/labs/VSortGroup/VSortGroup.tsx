// Styles
import './VSortGroup.sass'

// Composables
import { makeComponentProps } from '@/composables/component'
import { useProxiedModel } from '@/composables/proxiedModel'
import { fieldAccess, makeSortableProps, useSortable } from '@/composables/sortable'
import { makeTagProps } from '@/composables/tag'

// Utilities
import { mergeProps, useTemplateRef } from 'vue'
import { genericComponent, getPropertyFromItem, propsFactory, useRender } from '@/util'

// Types
import type { PropType } from 'vue'
import type { SortableMove, SortableOrientation } from '@/composables/sortable'
import type { GenericProps, JSXComponent, SelectItemKey } from '@/util'

export type VSortGroupSlots<T> = {
  default: {
    item: T
    index: number
    sortable: {
      handleProps: Record<string, unknown>
      isDragging: boolean
      isPending: boolean
      moveUp: () => void
      moveDown: () => void
    }
  }
}

export const makeVSortGroupProps = propsFactory({
  modelValue: {
    type: Array as PropType<readonly any[]>,
    default: () => ([]),
  },
  itemValue: {
    type: [String, Array, Function] as PropType<SelectItemKey>,
    default: 'value',
  },
  itemTitle: {
    type: [String, Array, Function] as PropType<SelectItemKey>,
    default: 'title',
  },
  itemTag: {
    type: [String, Object, Function] as PropType<string | JSXComponent>,
    default: 'div',
  },
  orientation: {
    type: String as PropType<SortableOrientation>,
    default: 'vertical',
  },
  disabled: Boolean,

  ...makeComponentProps(),
  ...makeSortableProps({ sortable: true, dropIndicator: 'placeholder' as const }),
  ...makeTagProps(),
}, 'VSortGroup')

export const VSortGroup = genericComponent<new <T>(
  props: {
    modelValue?: readonly T[]
    'onUpdate:modelValue'?: (value: T[]) => void
    onMove?: (move: SortableMove<T>) => void
  },
  slots: VSortGroupSlots<T>,
) => GenericProps<typeof props, typeof slots>>()({
  name: 'VSortGroup',

  props: makeVSortGroupProps(),

  emits: {
    'update:modelValue': (value: any[]) => true,
    move: (move: SortableMove) => true,
  },

  setup (props, { emit, slots }) {
    const model = useProxiedModel(props, 'modelValue')
    const root = useTemplateRef<HTMLElement>('root')

    function keyOf (item: unknown) {
      return getPropertyFromItem(item, props.itemValue, item)
    }

    const sortable = useSortable(props, {
      items: () => model.value,
      access: fieldAccess(keyOf, null),
      title: item => String(getPropertyFromItem(item, props.itemTitle, item) ?? ''),
      update: (items, change) => {
        model.value = items
        emit('move', change)
      },
      el: () => root.value,
      orientation: () => props.orientation,
      disabled: () => props.disabled,
    })

    function renderItems () {
      const items = sortable.displayItems.value
      const children = items.map((item, index) => {
        const key = keyOf(item)
        const actions = sortable.actions(key)
        return (
          <props.itemTag
            key={ key as PropertyKey }
            { ...mergeProps(sortable.rowProps(key), { class: 'v-sort-group__item' }) }
          >
            { slots.default?.({
              item,
              index,
              sortable: {
                handleProps: sortable.handleProps(key),
                isDragging: sortable.isDragging(key),
                isPending: sortable.isPending(key),
                ...actions,
              },
            })}
          </props.itemTag>
        )
      })
      const at = sortable.placeholderIndex(items.map(keyOf))
      if (at >= 0) {
        children.splice(at, 0, (
          <props.itemTag key={ `${sortable.sortableId}-placeholder` } { ...sortable.placeholderProps() } />
        ))
      }
      return children
    }

    useRender(() => (
      <props.tag
        ref="root"
        { ...mergeProps(sortable.containerProps.value, {
          class: [
            'v-sort-group',
            `v-sort-group--${props.orientation}`,
            props.class,
          ],
          style: props.style,
        })}
      >
        { renderItems() }
      </props.tag>
    ))

    return {}
  },
})

export type VSortGroup = InstanceType<typeof VSortGroup>
