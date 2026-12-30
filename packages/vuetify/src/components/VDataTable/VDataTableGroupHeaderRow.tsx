// Components
import { VDataTableColumn } from './VDataTableColumn'
import { VBtn } from '@/components/VBtn'
import { VCheckboxBtn } from '@/components/VCheckbox'

// Composables
import { useGroupBy } from './composables/group'
import { useHeaders } from './composables/headers'
import { useSelection } from './composables/select'
import { makeDensityProps } from '@/composables/density'
import { IconValue } from '@/composables/icons'
import { useLocale } from '@/composables/locale'

// Utilities
import { computed, toDisplayString, toRef } from 'vue'
import { genericComponent, propsFactory } from '@/util'

// Types
import type { PropType } from 'vue'
import type { Group } from './composables/group'
import type { VDataTableGroupHeaderRowSlots } from './VDataTableGroupHeaderRow.types'

export type { VDataTableGroupHeaderRowSlots }

export const makeVDataTableGroupHeaderRowProps = propsFactory({
  item: {
    type: Object as PropType<Group>,
    required: true,
  },
  groupCollapseIcon: {
    type: IconValue,
    default: '$tableGroupCollapse',
  },
  groupExpandIcon: {
    type: IconValue,
    default: '$tableGroupExpand',
  },
  selectGroupLabel: {
    type: String,
    default: '$vuetify.dataTable.ariaLabel.selectGroup',
  },
  ...makeDensityProps(),
}, 'VDataTableGroupHeaderRow')

export const VDataTableGroupHeaderRow = genericComponent<VDataTableGroupHeaderRowSlots>()({
  name: 'VDataTableGroupHeaderRow',

  props: makeVDataTableGroupHeaderRowProps(),

  setup (props, { slots }) {
    const { t } = useLocale()
    const { isGroupOpen, toggleGroup, extractRows } = useGroupBy()
    const { isSelected, isSomeSelected, select } = useSelection()
    const { columns } = useHeaders()

    const rows = computed(() => {
      return extractRows([props.item])
    })

    const colspan = toRef(() => columns.value.length - (columns.value.some(c => c.key === 'data-table-select') ? 1 : 0))

    return () => (
      <tr
        class="v-data-table-group-header-row"
        style={{
          '--v-data-table-group-header-row-depth': props.item.depth,
        }}
      >
        { columns.value.map(column => {
          if (column.key === 'data-table-group') {
            const isOpen = isGroupOpen(props.item)
            const buttonProps = {
              icon: isOpen ? props.groupCollapseIcon : props.groupExpandIcon,
              onClick: () => toggleGroup(props.item),
              'aria-expanded': isOpen,
            }

            return slots['data-table-group']?.({ item: props.item, count: rows.value.length, props: buttonProps }) ?? (
              <VDataTableColumn
                class="v-data-table-group-header-row__column"
                colspan={ colspan.value }
              >
                <VBtn
                  size="small"
                  variant="text"
                  aria-label={ toDisplayString(props.item.value) }
                  { ...buttonProps }
                />
                <span>{ props.item.value }</span>
                <span>({ rows.value.length })</span>
              </VDataTableColumn>
            )
          } else if (column.key === 'data-table-select') {
            const selectableRows = rows.value.filter(x => x.selectable)
            const modelValue = selectableRows.length > 0 && isSelected(selectableRows)
            const indeterminate = isSomeSelected(selectableRows) && !modelValue
            const selectGroup = (v: boolean) => select(selectableRows, v)
            return slots['data-table-select']?.({ props: { modelValue, indeterminate, 'onUpdate:modelValue': selectGroup } }) ?? (
              <VDataTableColumn class="v-data-table__td--select-row" noPadding>
                <VCheckboxBtn
                  aria-label={ t(props.selectGroupLabel) }
                  density={ props.density }
                  disabled={ selectableRows.length === 0 }
                  modelValue={ modelValue }
                  indeterminate={ indeterminate }
                  onUpdate:modelValue={ selectGroup }
                />
              </VDataTableColumn>
            )
          }

          return ''
        })}
      </tr>
    )
  },
})
