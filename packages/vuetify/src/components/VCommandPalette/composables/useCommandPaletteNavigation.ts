// Utilities
import { readonly, ref, shallowRef, watch } from 'vue'

// Types
import type { ComputedRef, Ref } from 'vue'
import type { VCommandPaletteItem } from '../commandPalette.types'
import { isActionItem } from '../shared'

export interface UseCommandPaletteNavigationOptions {
  filteredItems: ComputedRef<VCommandPaletteItem[]>
  onItemClick: (item: VCommandPaletteItem, event: KeyboardEvent | MouseEvent) => void
}

export interface UseCommandPaletteNavigationReturn {
  selectedIndex: Readonly<Ref<number>>
  getSelectedItem: () => VCommandPaletteItem | undefined
  execute: (index: number, event: KeyboardEvent | MouseEvent) => void
  executeSelected: (event: KeyboardEvent | MouseEvent) => void
  reset: () => void
  setSelectedIndex: (index: number) => void
}

function getItemKey (item: VCommandPaletteItem): string | undefined {
  if (!isActionItem(item)) return undefined
  return item.value !== undefined ? String(item.value) : item.title
}

function findFirstSelectableIndex (items: VCommandPaletteItem[]): number {
  return items.findIndex(item => isActionItem(item))
}

export function useCommandPaletteNavigation (
  options: UseCommandPaletteNavigationOptions
): UseCommandPaletteNavigationReturn {
  const selectedIndex = ref(0)
  const selectedItemKey = shallowRef<string | undefined>(undefined)

  watch(() => options.filteredItems.value, newItems => {
    if (selectedItemKey.value !== undefined) {
      const newIndex = newItems.findIndex(item =>
        isActionItem(item) && getItemKey(item) === selectedItemKey.value
      )
      if (newIndex !== -1) {
        selectedIndex.value = newIndex
        return
      }
    }

    reset()
  }, { immediate: true })

  function getSelectedItem (): VCommandPaletteItem | undefined {
    return options.filteredItems.value[selectedIndex.value]
  }

  function execute (index: number, event: KeyboardEvent | MouseEvent) {
    const item = options.filteredItems.value[index]
    if (item) {
      options.onItemClick(item, event)
    }
  }

  function executeSelected (event: KeyboardEvent | MouseEvent) {
    const item = getSelectedItem()
    if (item) {
      options.onItemClick(item, event)
    }
  }

  function reset () {
    const items = options.filteredItems.value
    const firstSelectableIndex = findFirstSelectableIndex(items)

    selectedIndex.value = firstSelectableIndex
    selectedItemKey.value = firstSelectableIndex === -1 ? undefined : getItemKey(items[firstSelectableIndex])
  }

  function setSelectedIndex (index: number) {
    // Ignore VList's reset to -1 when we have items - we manage selection on filter changes
    if (index === -1 && options.filteredItems.value.length > 0) {
      return
    }
    selectedIndex.value = index
    const item = options.filteredItems.value[index]
    selectedItemKey.value = item ? getItemKey(item) : undefined
  }

  return {
    selectedIndex: readonly(selectedIndex),
    getSelectedItem,
    execute,
    executeSelected,
    reset,
    setSelectedIndex,
  }
}
