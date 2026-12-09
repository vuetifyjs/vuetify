// Types
import type { DataTableItem } from '@/components/VDataTable/dataTable.types'

export type ExpandActions = {
  isExpanded: (item: DataTableItem) => boolean
  toggleExpand: (item: DataTableItem) => void
}

export {}
