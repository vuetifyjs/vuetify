// Utilities
import { inject } from 'vue'

// Types
import type { InjectionKey, Ref } from 'vue'
import type { VCommandPaletteActionItem, VCommandPaletteItem } from './commandPalette.types'

export interface CommandPaletteProvide {
  items: Ref<VCommandPaletteItem[]>
  filteredItems: Ref<VCommandPaletteItem[]>
  selectedIndex: Ref<number>
  search: Ref<string>
  setSelectedIndex: (index: number) => void
}

export const VCommandPaletteSymbol: InjectionKey<CommandPaletteProvide> = Symbol.for('vuetify:command-palette')

export const listItemKeys = ['value', 'title', 'subtitle', 'prependIcon', 'prependAvatar', 'appendIcon', 'appendAvatar'] as const

export function useCommandPalette () {
  const commandPalette = inject(VCommandPaletteSymbol)

  if (!commandPalette) {
    throw new Error('[Vuetify] useCommandPalette must be used within VCommandPalette')
  }

  return commandPalette
}

export function isActionItem (item: any): item is VCommandPaletteActionItem {
  return !item.type || item.type === 'item'
}
