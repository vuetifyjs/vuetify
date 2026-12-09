export type SortableVia = 'pointer' | 'keyboard' | 'action'

export type SortableDropPosition = 'between' | 'into' | 'any'

export type SortableDropIndicator = 'line' | 'placeholder'

export interface SortablePlace<T = unknown> {
  group: string | undefined
  parent: T | null
}

export interface SortableMove<T = unknown> {
  items: T[]
  from: SortablePlace<T>
  to: SortablePlace<T> & { before: T | null, after: T | null, into: T | null }
  via: SortableVia
}

export interface SortableItemSlot {
  handleProps: Record<string, unknown>
  isDragging: boolean
  isPending: boolean
  moveUp: () => void
  moveDown: () => void
}

export {}
