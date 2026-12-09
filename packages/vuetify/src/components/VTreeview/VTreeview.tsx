// Components
import { makeVTreeviewChildrenProps, VTreeviewChildren } from './VTreeviewChildren'
import { makeVListProps, useListItems, VList } from '@/components/VList/VList'
import { VListItem } from '@/components/VList/VListItem'

// Composables
import { useOpened } from './open'
import { useLocale } from '@/composables'
import { provideDefaults } from '@/composables/defaults'
import { makeFilterProps, useFilter } from '@/composables/filter'
import { useProxiedModel } from '@/composables/proxiedModel'
import { fieldAccess, useSortable } from '@/composables/sortable'

// Utilities
import { computed, provide, ref, toRaw, toRef } from 'vue'
import { genericComponent, getPropertyFromItem, isBoolean, isPrimitive, omit, propsFactory, useRender, wrapInArray } from '@/util'

// Types
import type { PropType } from 'vue'
import { VTreeviewSortableSymbol, VTreeviewSymbol } from './shared'
import type { VTreeviewChildrenSlots } from './VTreeviewChildren'
import type { ListItem } from '@/composables/list-items'
import type { SortableMove } from '@/composables/sortable'
import type { GenericProps, IndentLinesVariant } from '@/util'

function flatten (items: ListItem[], flat: ListItem[] = []) {
  for (const item of items) {
    flat.push(item)
    if (item.children) flatten(item.children, flat)
  }
  return flat
}

export const makeVTreeviewProps = propsFactory({
  openAll: Boolean,
  indentLines: [Boolean, String] as PropType<boolean | IndentLinesVariant>,
  indentLinesColor: String,
  indentLinesOpacity: [String, Number],
  search: String,
  hideNoData: Boolean,
  noDataText: {
    type: String,
    default: '$vuetify.noDataText',
  },

  ...makeFilterProps({ filterKeys: ['title'] }),
  ...omit(makeVTreeviewChildrenProps(), [
    'index',
    'path',
    'indentLinesVariant',
    'parentIndentLines',
    'isLastGroup',
  ]),
  ...omit(makeVListProps({
    collapseIcon: '$treeviewCollapse',
    expandIcon: '$treeviewExpand',
    slim: true,
    dropPosition: 'any' as const,
  }), ['nav', 'openStrategy', 'segmented']),

  modelValue: Array,
}, 'VTreeview')

export const VTreeview = genericComponent<new <T, O, A, S, M>(
  props: {
    items?: T[]
    opened?: O
    activated?: A
    selected?: S
    modelValue?: M
    'onUpdate:opened'?: (value: O) => void
    'onUpdate:activated'?: (value: A) => void
    'onUpdate:selected'?: (value: S) => void
    'onUpdate:modelValue'?: (value: M) => void
    'onUpdate:items'?: (value: T[]) => void
    onMove?: (move: SortableMove<T>) => void
  },
  slots: VTreeviewChildrenSlots<T> & {
    'no-data': never
  }
) => GenericProps<typeof props, typeof slots>>()({
  name: 'VTreeview',

  props: makeVTreeviewProps(),

  emits: {
    'update:opened': (val: unknown) => true,
    'update:activated': (val: unknown) => true,
    'update:selected': (val: unknown) => true,
    'update:modelValue': (val: unknown) => true,
    'update:items': (val: unknown[]) => true,
    move: (move: SortableMove) => true,
    'click:open': (value: { id: unknown, value: boolean, path: unknown[] }) => true,
    'click:select': (value: { id: unknown, value: boolean, path: unknown[] }) => true,
  },

  setup (props, { slots, emit }) {
    const { t } = useLocale()
    const itemsModel = useProxiedModel(props, 'items')
    const vListRef = ref<VList>()

    function keyOf (item: unknown) {
      return isPrimitive(item) ? item : getPropertyFromItem(item, props.itemValue, item)
    }

    function toKey (value: unknown) {
      return props.returnObject ? keyOf(value) : value
    }

    // Assigned once the opened/selected state exists, which itself derives from the sorted items
    const tree = {
      opened: (): unknown[] => [],
      open: (raw: unknown) => {},
      activated: (): unknown[] => [],
      selected: (): unknown[] => [],
      findRaw: (key: unknown): unknown => key,
    }

    const sortable = useSortable(props, {
      items: () => (props.sortable ? itemsModel.value : props.items) ?? [],
      access: fieldAccess(keyOf, props.itemChildren),
      title: item => String((isPrimitive(item) ? item : getPropertyFromItem(item, props.itemTitle)) ?? ''),
      update: (items, change) => {
        itemsModel.value = items
        emit('move', change)
      },
      el: () => vListRef.value?.$el,
      isOpen: key => tree.opened().some(value => toKey(value) === key),
      open: key => tree.open(props.returnObject ? tree.findRaw(key) : key),
      selections: () => [new Set(tree.activated().map(toKey)), new Set(tree.selected().map(toKey))],
      disabled: () => !!props.search,
    })
    provide(VTreeviewSortableSymbol, { ...sortable, keyOf })

    const { items } = useListItems(props, () => sortable.displayItems.value)
    const activeColor = toRef(() => props.activeColor)
    const baseColor = toRef(() => props.baseColor)
    const color = toRef(() => props.color)
    const activated = useProxiedModel(props, 'activated')
    const _selected = useProxiedModel(props, 'selected')

    const selected = computed({
      get: () => props.modelValue ?? _selected.value,
      set (val) {
        _selected.value = val
        emit('update:modelValue', val)
      },
    })

    const flatItems = computed(() => flatten(items.value))
    const search = toRef(() => props.search)
    const { filteredItems } = useFilter(props, flatItems, search)
    const opened = useOpened(props, items, filteredItems, () => vListRef.value?.getPath)

    Object.assign(tree, {
      opened: () => opened.value,
      open: (raw: unknown) => {
        if (raw != null) opened.value = [...opened.value, raw]
      },
      activated: () => wrapInArray(activated.value),
      selected: () => (selected.value as unknown[] | undefined) ?? [],
      findRaw: (key: unknown) => flatItems.value.find(item => keyOf(item.raw) === key)?.raw,
    })

    const visibleIds = computed(() => {
      if (!search.value) return null
      const getPath = vListRef.value?.getPath
      if (!getPath) return null
      return new Set(filteredItems.value.flatMap(item => {
        const itemVal = props.returnObject ? item.raw : item.props.value
        return [
          ...getPath(itemVal),
          ...getChildren(itemVal),
        ].map(toRaw)
      }))
    })

    function getChildren (id: unknown) {
      const arr: unknown[] = []
      const queue = ((vListRef.value?.children.get(toRaw(id)) ?? []).slice())
      while (queue.length) {
        const child = queue.shift()
        if (!child) continue
        arr.push(child)
        queue.push(...((vListRef.value?.children.get(child) ?? []).slice()))
      }
      return arr
    }

    provide(VTreeviewSymbol, { visibleIds })

    provideDefaults({
      VTreeviewGroup: {
        activeColor,
        baseColor,
        color,
        collapseIcon: toRef(() => props.collapseIcon),
        expandIcon: toRef(() => props.expandIcon),
      },
      VTreeviewItem: {
        activeClass: toRef(() => props.activeClass),
        activeColor,
        baseColor,
        color,
        density: toRef(() => props.density),
        disabled: toRef(() => props.disabled),
        lines: toRef(() => props.lines),
        variant: toRef(() => props.variant),
      },
    })

    useRender(() => {
      const listProps = VList.filterProps(props)
      const treeviewChildrenProps = VTreeviewChildren.filterProps(props)
      const indentLinesVariant = isBoolean(props.indentLines) ? 'default' : props.indentLines

      return (
        <VList
          ref={ vListRef }
          { ...listProps }
          segmented={ false }
          items={ sortable.displayItems.value as any[] }
          sortable={ false }
          { ...sortable.containerProps.value }
          class={[
            'v-treeview',
            sortable.containerProps.value.class,
            {
              'v-treeview--fluid': props.fluid,
            },
            props.class,
          ]}
          role="tree"
          openStrategy="multiple"
          style={[
            {
              '--v-treeview-indent-line-color': props.indentLinesColor,
              '--v-treeview-indent-line-opacity': props.indentLinesOpacity,
            },
            props.style,
          ]}
          v-model:opened={ opened.value }
          v-model:activated={ activated.value }
          v-model:selected={ selected.value }
        >
          { visibleIds.value?.size === 0 && !props.hideNoData && (
            slots['no-data']?.() ?? (<VListItem key="no-data" title={ t(props.noDataText) } />)
          )}
          <VTreeviewChildren
            { ...treeviewChildrenProps }
            density={ props.density }
            returnObject={ props.returnObject }
            items={ items.value }
            parentIndentLines={ props.indentLines ? [] : undefined }
            indentLinesVariant={ indentLinesVariant }
            v-slots={ slots }
          ></VTreeviewChildren>
        </VList>
      )
    })

    return { }
  },
})

export type VTreeview = InstanceType<typeof VTreeview>
