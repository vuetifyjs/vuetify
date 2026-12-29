// Components
import { VDataTableColumn } from './VDataTableColumn'
import { VCheckboxBtn } from '@/components/VCheckbox'
import { VChip } from '@/components/VChip'
import { VIcon } from '@/components/VIcon'
import { VSelect } from '@/components/VSelect'

// Composables
import { useHeaders } from './composables/headers'
import { useLoadingConfig } from './composables/loading'
import {
  DEFAULT_MIN_COLUMN_WIDTH,
  KEYBOARD_RESIZE_LARGE_STEP,
  KEYBOARD_RESIZE_STEP,
  parseColumnWidth,
  useResizable,
} from './composables/resizable'
import { useSelection } from './composables/select'
import { useSort } from './composables/sort'
import { useBackgroundColor } from '@/composables/color'
import { injectNestedDefaults } from '@/composables/defaults'
import { makeDensityProps } from '@/composables/density'
import { makeDisplayProps, useDisplay } from '@/composables/display'
import { IconValue } from '@/composables/icons'
import { LoaderSlot, makeLoaderProps, useLoader } from '@/composables/loader'
import { useLocale } from '@/composables/locale'

// Utilities
import { computed, mergeProps, nextTick } from 'vue'
import { convertToUnit, genericComponent, isString, propsFactory, useRender, wrapInArray } from '@/util'

// Types
import type { CSSProperties, PropType } from 'vue'
import type { InternalDataTableHeader } from './types'
import type { HeadersSlotProps, VDataTableHeaderCellColumnSlotProps, VDataTableHeadersSlots } from './VDataTableHeaders.types'
import type { ItemProps } from '@/composables/list-items'

export type { HeadersSlotProps, VDataTableHeaderCellColumnSlotProps, VDataTableHeadersSlots }

export const makeVDataTableHeadersProps = propsFactory({
  color: String,
  disableSort: Boolean,
  fixedHeader: Boolean,
  multiSort: Boolean,
  initialSortOrder: String as PropType<'asc' | 'desc'>,
  sortIcon: {
    type: IconValue,
    // default: '$sort', // maybe in v4
  },
  sortAscIcon: {
    type: IconValue,
    default: '$sortAsc',
  },
  sortDescIcon: {
    type: IconValue,
    default: '$sortDesc',
  },
  headerProps: {
    type: Object as PropType<Record<string, any>>,
  },
  selectAllLabel: {
    type: String,
    default: '$vuetify.dataTable.ariaLabel.selectAll',
  },

  /** @deprecated */
  sticky: Boolean,

  ...makeDensityProps(),
  ...makeDisplayProps(),
  ...makeLoaderProps(),
}, 'VDataTableHeaders')

export const VDataTableHeaders = genericComponent<VDataTableHeadersSlots>()({
  name: 'VDataTableHeaders',

  props: makeVDataTableHeadersProps(),

  setup (props, { slots }) {
    const { t } = useLocale()
    const { toggleSort, sortBy, isSorted } = useSort()
    const { someSelected, allSelected, selectAll, showSelectAll } = useSelection()
    const { columns, headers } = useHeaders()
    const {
      activeColumn,
      getColumnWidth,
      isColumnResizable,
      startResize,
      resizeColumnBy,
      resetColumnWidth,
      shouldSuppressClick,
    } = useResizable()
    const { loaderClasses } = useLoader(props)
    const selectDefaults = injectNestedDefaults<VSelect['$props']>('VSelect')

    function getFixedStyles (column: InternalDataTableHeader, y: number): CSSProperties | undefined {
      if (!(props.sticky || props.fixedHeader) && !column.fixed) return undefined

      const fixedSide = isString(column.fixed) ? column.fixed
        : column.fixed ? 'start'
        : 'none'

      return {
        position: 'sticky',
        insetInlineStart: fixedSide === 'start' ? convertToUnit(column.fixedOffset) : undefined,
        insetInlineEnd: fixedSide === 'end' ? convertToUnit(column.fixedEndOffset) : undefined,
        top: (props.sticky || props.fixedHeader) ? `calc(var(--v-table-header-height) * ${y})` : undefined,
      }
    }
    function handleEnterKeyPress (event: KeyboardEvent, column: InternalDataTableHeader) {
      if (event.target !== event.currentTarget) return
      if (event.key === 'Enter' && !props.disableSort) {
        toggleSort(column, event)
      }
    }
    function handleResizerKeydown (event: KeyboardEvent, column: InternalDataTableHeader) {
      const step = event.shiftKey ? KEYBOARD_RESIZE_LARGE_STEP : KEYBOARD_RESIZE_STEP
      const headerElement = (event.currentTarget as HTMLElement | null)?.closest('th') ?? null

      if (event.key === 'ArrowRight') {
        event.preventDefault()
        event.stopPropagation()
        resizeColumnBy(column, step, headerElement)
      } else if (event.key === 'ArrowLeft') {
        event.preventDefault()
        event.stopPropagation()
        resizeColumnBy(column, -step, headerElement)
      } else if (event.key === 'Home' || event.key === 'Enter') {
        event.preventDefault()
        event.stopPropagation()
        resetColumnWidth(column)
      }
    }
    function renderResizer (column: InternalDataTableHeader, resolvedWidth: number | string | undefined) {
      const minWidth = parseColumnWidth(column.minWidth) ?? DEFAULT_MIN_COLUMN_WIDTH
      const maxWidth = parseColumnWidth(column.maxWidth)
      const currentWidth = parseColumnWidth(resolvedWidth)

      return (
        <div
          class={[
            'v-data-table__resizer',
            {
              'v-data-table__resizer--active': activeColumn.value === column.key,
            },
          ]}
          role="separator"
          aria-orientation="vertical"
          aria-label={ t('$vuetify.dataTable.ariaLabel.resizeColumn', column.title ?? column.key ?? '') }
          aria-valuemin={ minWidth }
          aria-valuemax={ maxWidth }
          aria-valuenow={ currentWidth != null ? Math.round(currentWidth) : undefined }
          tabindex={ 0 }
          onClick={ (event: MouseEvent) => event.stopPropagation() }
          onMousedown={ (event: MouseEvent) => event.stopPropagation() }
          onPointerdown={ (event: PointerEvent) => {
            const headerElement = (event.currentTarget as HTMLElement | null)?.closest('th') ?? null
            startResize(event, column, headerElement)
          }}
          onDblclick={ (event: MouseEvent) => {
            event.stopPropagation()
            resetColumnWidth(column)
          }}
          onKeydown={ (event: KeyboardEvent) => handleResizerKeydown(event, column) }
        />
      )
    }
    function getSortIcon (column: InternalDataTableHeader) {
      const item = sortBy.value.find(item => item.key === column.key)

      switch (item?.order) {
        case 'asc': return props.sortAscIcon
        case 'desc': return props.sortDescIcon
        default: return props.sortIcon ||
          (
            (column.initialSortOrder ?? props.initialSortOrder) === 'asc'
              ? props.sortAscIcon
              : props.sortDescIcon
          )
      }
    }

    const { backgroundColorClasses, backgroundColorStyles } = useBackgroundColor(() => props.color)

    const { displayClasses, mobile } = useDisplay(props)

    const loadingConfig = useLoadingConfig(() => props.loading, () => props.color)

    const slotProps = computed(() => ({
      headers: headers.value,
      columns: columns.value,
      toggleSort,
      isSorted,
      sortBy: sortBy.value,
      someSelected: someSelected.value,
      allSelected: allSelected.value,
      selectAll,
      getSortIcon,
    } satisfies HeadersSlotProps))

    const headerCellClasses = computed(() => ([
      'v-data-table__th',
      {
        'v-data-table__th--sticky': (props.sticky || props.fixedHeader),
      },
      displayClasses.value,
      loaderClasses.value,
    ]))

    const VDataTableHeaderCell = ({ column, x, y }: { column: InternalDataTableHeader, x: number, y: number }) => {
      const noPadding = column.key === 'data-table-select' || column.key === 'data-table-expand'
      const isEmpty = column.key === 'data-table-group' && column.width === 0 && !column.title
      const headerProps = mergeProps(props.headerProps ?? {}, column.headerProps ?? {})
      const isSortable = column.sortable && !props.disableSort
      const isResizable = isColumnResizable(column)
      const resolvedWidth = getColumnWidth(column)
      const sortItem = isSortable ? sortBy.value.find(item => item.key === column.key) : undefined
      const ariaSort = sortItem?.order === 'asc'
        ? 'ascending'
        : sortItem?.order === 'desc'
          ? 'descending'
          : undefined

      return (
        <VDataTableColumn
          tag="th"
          aria-sort={ ariaSort }
          align={ column.align }
          class={[
            {
              'v-data-table__th--sortable': isSortable,
              'v-data-table__th--sorted': isSorted(column),
              'v-data-table__th--fixed': column.fixed,
              'v-data-table__th--resizable': isResizable,
            },
            ...headerCellClasses.value,
          ]}
          style={{
            width: convertToUnit(resolvedWidth),
            minWidth: convertToUnit(column.minWidth),
            maxWidth: convertToUnit(column.maxWidth),
            ...getFixedStyles(column, y),
          }}
          colspan={ column.colspan }
          rowspan={ column.rowspan }
          fixed={ column.fixed }
          nowrap={ column.nowrap }
          lastFixed={ column.lastFixed }
          firstFixedEnd={ column.firstFixedEnd }
          noPadding={ noPadding }
          empty={ isEmpty }
          tabindex={ isSortable ? 0 : undefined }
          onClick={ isSortable ? (event: PointerEvent) => {
            if (shouldSuppressClick()) return
            toggleSort(column, event)
          } : undefined }
          onKeydown={ isSortable ? (event: KeyboardEvent) => handleEnterKeyPress(event, column) : undefined }
          { ...headerProps }
        >
          {{
            default: () => {
              const columnSlotName = `header.${column.key}` as const
              const columnSlotProps: VDataTableHeaderCellColumnSlotProps = {
                column,
                selectAll,
                isSorted,
                toggleSort,
                sortBy: sortBy.value,
                someSelected: someSelected.value,
                allSelected: allSelected.value,
                getSortIcon,
              }

              let content
              if (slots[columnSlotName]) {
                content = slots[columnSlotName]!(columnSlotProps)
              } else if (isEmpty) {
                content = ''
              } else if (column.key === 'data-table-select') {
                content = slots['header.data-table-select']?.(columnSlotProps) ?? (showSelectAll.value && (
                  <VCheckboxBtn
                    aria-label={ t(props.selectAllLabel) }
                    color={ props.color }
                    density={ props.density }
                    modelValue={ allSelected.value }
                    indeterminate={ someSelected.value && !allSelected.value }
                    onUpdate:modelValue={ selectAll }
                  />
                ))
              } else {
                content = (
                  <div class="v-data-table-header__content">
                    <span>{ column.title }</span>
                    { column.sortable && !props.disableSort && (
                      <VIcon
                        key="icon"
                        class="v-data-table-header__sort-icon"
                        icon={ getSortIcon(column) }
                      />
                    )}
                    { props.multiSort && isSorted(column) && (
                      <div
                        key="badge"
                        class={[
                          'v-data-table-header__sort-badge',
                          ...backgroundColorClasses.value,
                        ]}
                        style={ backgroundColorStyles.value }
                      >
                        { sortBy.value.findIndex(x => x.key === column.key) + 1 }
                      </div>
                    )}
                  </div>
                )
              }

              return isResizable ? (
                <>
                  { content }
                  { renderResizer(column, resolvedWidth) }
                </>
              ) : content
            },
          }}
        </VDataTableColumn>
      )
    }

    const VDataTableMobileHeaderCell = () => {
      const sortableColumns = computed<ItemProps['items']>(() => {
        return columns.value.filter(column => column?.sortable && !props.disableSort)
      })
      const showSelectColumn = columns.value.find(column => column.key === 'data-table-select')
      const sortingChips = computed<InternalDataTableHeader | InternalDataTableHeader[] | null>({
        get: () => sortableColumns.value.filter(({ key }) => sortBy.value.some(v => v.key === key)),
        set: val => {
          const sortedColumns = wrapInArray(val)
          const activeSortKeys = sortBy.value.map(v => v.key)
          const newColumnsToSort = sortedColumns.filter(({ key }) => !activeSortKeys.includes(key!))
          newColumnsToSort.forEach(column => toggleSort(column))
          // sortBy is proxied model, needs nextTick after toggleSort
          nextTick(() => sortBy.value = sortBy.value.filter(({ key }) => sortedColumns.some(c => c.key === key)))
        },
      })

      function renderSortSelect () {
        return (
          <VSelect
            v-model={ sortingChips.value }
            chips
            color={ props.color }
            class="v-data-table__td-sort-select"
            clearable
            density="default"
            items={ sortableColumns.value }
            label={ t('$vuetify.dataTable.sortBy') }
            multiple={ props.multiSort }
            variant={ selectDefaults.value?.variant ?? 'underlined' }
            returnObject
            onClick:clear={ () => sortBy.value = [] }
          >
            {{
              chip: ({ internalItem }) => (
                <VChip
                  onClick={ internalItem.raw.sortable ? () => toggleSort(internalItem.raw, undefined, true) : undefined }
                  onMousedown={ (e: MouseEvent) => {
                    e.preventDefault()
                    e.stopPropagation()
                  }}
                >
                  { internalItem.title }
                  <VIcon
                    class={[
                      'v-data-table__td-sort-icon',
                      isSorted(internalItem.raw) && 'v-data-table__td-sort-icon-active',
                    ]}
                    icon={ getSortIcon(internalItem.raw) }
                    size="small"
                  />
                </VChip>
              ),
            }}
          </VSelect>
        )
      }

      function renderSelectAll () {
        return (
          <VCheckboxBtn
            aria-label={ t(props.selectAllLabel) }
            class="v-data-table-header__select-all"
            color={ props.color }
            density="compact"
            modelValue={ allSelected.value }
            indeterminate={ someSelected.value && !allSelected.value }
            onUpdate:modelValue={ () => selectAll(!allSelected.value) }
          />
        )
      }

      return (
        <VDataTableColumn
          tag="th"
          class={[
            ...headerCellClasses.value,
          ]}
          colspan={ headers.value.length + 1 }
          { ...props.headerProps }
        >
          <div class="v-data-table-header__content">
            { slots['mobile.header']?.(slotProps.value) ?? (
              <>
                { sortableColumns.value.length > 0 && renderSortSelect() }
                { showSelectColumn && showSelectAll.value && renderSelectAll() }
              </>
            )}
          </div>
        </VDataTableColumn>
      )
    }

    const showMobileHeader = computed(() => {
      if (slots['mobile.header']) return true
      const hasSortableColumns = columns.value.some(column => column?.sortable && !props.disableSort)
      const hasSelectionControl = showSelectAll.value && columns.value.some(column => column.key === 'data-table-select')
      return hasSortableColumns || hasSelectionControl
    })

    useRender(() => {
      return mobile.value ? (
        <>
          { showMobileHeader.value && (
            <tr>
              <VDataTableMobileHeaderCell />
            </tr>
          )}
        </>
      ) : (
        <>
          { slots.headers
            ? slots.headers(slotProps.value)
            : headers.value.map((row, y) => (
              <tr>
                { row.map((column, x) => (
                  <VDataTableHeaderCell key={ column.key ?? x } column={ column } x={ x } y={ y } />
                ))}
              </tr>
            ))}

          { loadingConfig.active.value && ['start', 'both'].includes(loadingConfig.side.value) && (
            <tr class="v-data-table-progress">
              <th colspan={ columns.value.length }>
                <LoaderSlot
                  name="v-data-table-progress"
                  absolute
                  active
                  color={ loadingConfig.color.value }
                  indeterminate
                  v-slots={{ default: slots.loader }}
                />
              </th>
            </tr>
          )}
        </>
      )
    })
  },
})

export type VDataTableHeaders = InstanceType<typeof VDataTableHeaders>
