// Types
import type { ComputedRef, InjectionKey } from 'vue'
import type { ToggleListItemSlot } from './shared.types'
import type { useSortable } from '@/composables/sortable'

export type { ToggleListItemSlot }

export interface TreeViewProvide {
  visibleIds: ComputedRef<Set<unknown> | null>
}

export const VTreeviewSymbol: InjectionKey<TreeViewProvide> = Symbol.for('vuetify:v-treeview')

export const VTreeviewSortableSymbol: InjectionKey<
  ReturnType<typeof useSortable> & { keyOf: (item: unknown) => unknown }
> = Symbol.for('vuetify:v-treeview-sortable')
