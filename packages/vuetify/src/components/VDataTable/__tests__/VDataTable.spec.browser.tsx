// Components
import { VDataTable } from '../VDataTable'
import { VDefaultsProvider } from '@/components/VDefaultsProvider'

// Utilities
import { page, render, screen, showcase, userEvent } from '@test'
import { cdp } from 'vitest/browser'
import { createApp, nextTick, ref, shallowRef } from 'vue'
import { createVuetify } from '@/framework'

const DESSERT_HEADERS = [
  { title: 'Dessert (100g serving)', key: 'name' },
  { title: 'Calories', key: 'calories' },
  { title: 'Fat (g)', key: 'fat' },
  { title: 'Carbs (g)', key: 'carbs' },
  { title: 'Protein (g)', key: 'protein' },
  { title: 'Iron (%)', key: 'iron' },
  { title: 'Group', key: 'group' },
]

const DESSERT_ITEMS = [
  { name: 'Frozen Yogurt', calories: 159, fat: 6.0, carbs: 24, protein: 4.0, iron: '1%', group: 1 },
  { name: 'Ice cream sandwich', calories: 237, fat: 9.0, carbs: 37, protein: 4.3, iron: '1%', group: 3 },
  { name: 'Eclair', calories: 262, fat: 16.0, carbs: 23, protein: 6.0, iron: '7%', group: 2 },
  { name: 'Cupcake', calories: 305, fat: 3.7, carbs: 67, protein: 4.3, iron: '8%', group: 2 },
  { name: 'Gingerbread', calories: 356, fat: 16.0, carbs: 49, protein: 3.9, iron: '16%', group: 3 },
  { name: 'Jelly bean', calories: 375, fat: 0.0, carbs: 94, protein: 0.0, iron: '0%', group: 1 },
  { name: 'Lollipop', calories: 392, fat: 0.2, carbs: 98, protein: 0, iron: '2%', group: 2 },
  { name: 'Honeycomb', calories: 408, fat: 3.2, carbs: 87, protein: 6.5, iron: '45%', group: 3 },
  { name: 'Donut', calories: 452, fat: 25.0, carbs: 51, protein: 4.9, iron: '22%', group: 3 },
  { name: 'KitKat', calories: 518, fat: 26.0, carbs: 65, protein: 7, iron: '6%', group: 1 },
]

const stories = {
  'With empty text': <VDataTable items={[]} headers={ DESSERT_HEADERS } />,
  'With top & bottom slots': (
    <VDataTable>
      {{
        top: () => <div id="top">TOP</div>,
        bottom: () => <div id="bottom">BOTTOM</div>,
      }}
    </VDataTable>
  ),
  'With headers slot': (
    <VDataTable>
      {{ headers: () => <div id="headers">headers</div> }}
    </VDataTable>
  ),
  'With colgroup slot': (
    <VDataTable items={ DESSERT_ITEMS } headers={ DESSERT_HEADERS }>
      {{
        colgroup: ({ columns }) => (
          <colgroup>
            { columns.map(column => (
              <col id={ column.key! }></col>
            ))}
          </colgroup>
        ),
      }}
    </VDataTable>
  ),
  'With item slot': (
    <VDataTable items={ DESSERT_ITEMS } headers={ DESSERT_HEADERS } itemsPerPage={ 10 }>
      {{
        item: ({ columns, internalItem }) => (
          <tr class="custom-row">
            { columns.map(column => (column.key ? (<td>{ internalItem.columns[column.key] }</td>) : null)) }
          </tr>
        ),
      }}
    </VDataTable>
  ),
  'With header.* slots': (
    <VDataTable items={ DESSERT_ITEMS } headers={ DESSERT_HEADERS } showSelect showExpand>
      {{
        'header.data-table-expand': () => <h1>expand</h1>,
        'header.data-table-select': () => <h2>select</h2>,
        'header.name': ({ column }) => <h3>{ column.title }</h3>,
      }}
    </VDataTable>
  ),
  'With item.* slots': (
    <VDataTable items={ DESSERT_ITEMS } headers={ DESSERT_HEADERS } showSelect showExpand>
      {{
        'item.data-table-expand': () => <h1>expand</h1>,
        'item.data-table-select': () => <h2>select</h2>,
        'item.name': ({ value }) => <h3>{ value }</h3>,
      }}
    </VDataTable>
  ),
}

describe('VDataTable', () => {
  it('should reset page when searching', async () => {
    const search = ref()
    const updatePage = vi.fn()
    render(() => (
      <VDataTable
        headers={ DESSERT_HEADERS }
        items={ DESSERT_ITEMS }
        itemsPerPage={ 5 }
        search={ search.value }
        onUpdate:page={ updatePage }
      />
    ))

    await userEvent.click(screen.getByCSS('.v-btn[aria-label="Next page"]'))

    search.value = 'a'

    await nextTick()

    expect(updatePage).toHaveBeenCalledTimes(2)
    expect(updatePage).toHaveBeenNthCalledWith(1, 2)
    expect(updatePage).toHaveBeenNthCalledWith(2, 1)
  })

  it('should let nested VSelect defaults override variant of sort and items-per-page selects', async () => {
    render(() => (
      <VDefaultsProvider defaults={{
        VDataTableHeaders: { VSelect: { variant: 'solo' } },
        VDataTableFooter: { VSelect: { variant: 'solo' } },
      }}
      >
        <VDataTable headers={ DESSERT_HEADERS } items={ DESSERT_ITEMS } mobile />
      </VDefaultsProvider>
    ))

    const fields = screen.getAllByCSS('.v-select .v-field')
    expect(fields).toHaveLength(2)
    for (const field of fields) {
      expect(field).toHaveClass('v-field--variant-solo')
    }
  })

  // https://github.com/vuetifyjs/vuetify/issues/16999
  it('should search in nested keys', async () => {
    const nestedItems = [
      { foo: { bar: 'hello' } },
      { foo: { bar: 'world' } },
    ]

    const headers = [
      { key: 'unique', value: 'foo.bar', title: 'Column' },
    ]

    const search = ref()

    render(() => (
      <VDataTable
        headers={ headers }
        items={ nestedItems }
        search={ search.value }
      />
    ))

    let bodyRows = screen.getAllByCSS('tbody tr')
    expect(bodyRows).toHaveLength(2)
    expect(bodyRows.map(x => x.textContent)).toEqual(['hello', 'world'])

    search.value = 'hello'
    await nextTick()

    bodyRows = screen.getAllByCSS('tbody tr')
    expect(bodyRows).toHaveLength(1)
    expect(bodyRows.map(x => x.textContent)).toEqual(['hello'])
  })

  it('should not emit click:row event when clicking select or expand', async () => {
    const onClick = vi.fn()
    render(() => (
      <VDataTable
        headers={ DESSERT_HEADERS }
        items={ DESSERT_ITEMS }
        showSelect
        showExpand
        onClick:row={ onClick }
      />
    ))

    await userEvent.click(screen.getAllByCSS('tbody tr .v-checkbox-btn')[2])
    await userEvent.click(screen.getAllByCSS('tbody tr .v-btn')[3])

    expect(onClick).not.toHaveBeenCalled()

    await userEvent.click(screen.getAllByCSS('tbody tr')[1])

    expect(onClick).toHaveBeenCalledTimes(1)
  })

  // https://github.com/vuetifyjs/vuetify/issues/17226
  it('should change page if we are trying to display a page beyond current page count', async () => {
    const items = ref(DESSERT_ITEMS.slice())
    const updatePage = vi.fn()
    render(() => (
      <VDataTable
        headers={ DESSERT_HEADERS }
        items={ items.value }
        itemsPerPage={ 5 }
        onUpdate:page={ updatePage }
      />
    ))

    await userEvent.click(screen.getByCSS('.v-btn[aria-label="Next page"]'))

    items.value = DESSERT_ITEMS.slice(0, 5)

    await nextTick()

    expect(updatePage).toHaveBeenCalledTimes(2)
    expect(updatePage).toHaveBeenNthCalledWith(1, 2)
    expect(updatePage).toHaveBeenNthCalledWith(2, 1)
  })

  // https://github.com/vuetifyjs/vuetify/issues/19069
  it('should update the select all checkbox when changing the select-strategy', async () => {
    const strategy = ref<'single' | 'all' | 'page'>('single')
    render(() => (
      <VDataTable
        headers={ DESSERT_HEADERS }
        items={ DESSERT_ITEMS }
        selectStrategy={ strategy.value }
        showSelect
      />
    ))

    expect(screen.queryAllByCSS('thead .v-selection-control')).toHaveLength(0)

    strategy.value = 'all'
    await nextTick()

    expect(screen.queryAllByCSS('thead .v-selection-control')).toHaveLength(1)

    strategy.value = 'page'
    await nextTick()

    expect(screen.queryAllByCSS('thead .v-selection-control')).toHaveLength(1)
  })

  it('should select all only filtered items with select-strategy="filtered"', async () => {
    const selected = ref<string[]>(['Donut'])
    render(() => (
      <VDataTable
        v-model={ selected.value }
        headers={ DESSERT_HEADERS }
        items={ DESSERT_ITEMS }
        itemValue="name"
        itemsPerPage={ 2 }
        search="c"
        selectStrategy="filtered"
        showSelect
      />
    ))

    await userEvent.click(screen.getByCSS('thead .v-selection-control input'))
    expect(selected.value).toEqual(['Donut', 'Ice cream sandwich', 'Eclair', 'Cupcake', 'Honeycomb'])
    expect(screen.getByCSS('thead .v-selection-control input')).toBeChecked()

    await userEvent.click(screen.getByCSS('thead .v-selection-control input'))
    expect(selected.value).toEqual(['Donut'])
  })

  it('should select deep-equal rows separately with return-object', async () => {
    const items = [DESSERT_ITEMS[0], DESSERT_ITEMS[1], { ...DESSERT_ITEMS[0] }]
    const selected = shallowRef<any[]>([])
    render(() => (
      <VDataTable
        v-model={ selected.value }
        headers={ DESSERT_HEADERS }
        items={ items }
        returnObject
        showSelect
      />
    ))
    const selectedRows = () => screen.getAllByCSS('tbody tr').map(row => row.hasAttribute('data-selected'))

    await userEvent.click(screen.getAllByCSS('tbody .v-selection-control input')[2])
    expect(selected.value).toEqual([items[2]])
    expect(selected.value[0]).toBe(items[2])
    expect(selectedRows()).toEqual([false, false, true])

    selected.value = JSON.parse(JSON.stringify([items[0], items[2]]))
    await nextTick()
    expect(selectedRows()).toEqual([true, false, true])
  })

  describe('selecting a range with shift + click', () => {
    function renderTable (props: Record<string, unknown>) {
      const selected = ref<string[]>([])
      render(() => (
        <VDataTable
          v-model={ selected.value }
          headers={ DESSERT_HEADERS }
          items={ DESSERT_ITEMS }
          itemValue="name"
          showSelect
          { ...props }
        />
      ))

      async function clickRow (name: string, modifiers?: 'Shift'[]) {
        const row = screen.getAllByCSS('tbody tr').find(row => row.textContent?.includes(name))!
        await userEvent.click(row.querySelector('.v-selection-control input')!, { modifiers })
      }

      return { selected, clickRow }
    }

    it('should select the rows between the clicked ones in a grouped table', async () => {
      const { selected, clickRow } = renderTable({ groupBy: [{ key: 'group', order: 'asc' }], openAll: true })

      await clickRow('Cupcake')
      await clickRow('Ice cream sandwich', ['Shift'])

      expect(selected.value).toEqual(['Cupcake', 'Lollipop', 'Ice cream sandwich'])
    })

    it('should start from the same row after sorting', async () => {
      const { selected, clickRow } = renderTable({ itemsPerPage: 5 })

      await clickRow('Eclair')
      await userEvent.click(screen.getByText('Fat (g)'))
      await clickRow('Lollipop', ['Shift'])

      expect(selected.value).toEqual(['Eclair', 'Lollipop'])
    })

    it('should select a single row when the first one is on another page', async () => {
      const { selected, clickRow } = renderTable({ itemsPerPage: 5 })

      await clickRow('Frozen Yogurt')
      await userEvent.click(screen.getByCSS('.v-btn[aria-label="Next page"]'))
      await clickRow('Honeycomb', ['Shift'])
      expect(selected.value).toEqual(['Frozen Yogurt', 'Honeycomb'])

      await clickRow('KitKat', ['Shift'])
      expect(selected.value).toEqual(['Frozen Yogurt', 'Honeycomb', 'Donut', 'KitKat'])
    })

    it('should not reach rows of the same group on another page', async () => {
      const { selected, clickRow } = renderTable({
        groupBy: [{ key: 'group', order: 'asc' }],
        itemsPerPage: 7,
        openAll: true,
        pageBy: 'any',
      })

      await clickRow('Eclair')
      await userEvent.click(screen.getByCSS('.v-btn[aria-label="Next page"]'))
      await clickRow('Lollipop')
      await userEvent.click(screen.getByCSS('.v-btn[aria-label="Previous page"]'))
      await clickRow('Frozen Yogurt', ['Shift'])

      expect(selected.value).toEqual(['Eclair', 'Lollipop', 'Frozen Yogurt'])
    })

    it('should skip rows inside a collapsed group', async () => {
      const { selected, clickRow } = renderTable({
        groupBy: [{ key: 'group', order: 'asc' }],
        openAll: true,
      })

      await clickRow('KitKat')
      await userEvent.click(screen.getAllByCSS('.v-data-table-group-header-row .v-btn')[1])
      await clickRow('Ice cream sandwich', ['Shift'])

      expect(selected.value).toEqual(['KitKat', 'Ice cream sandwich'])
    })

    it('should select upwards and skip rows that are not selectable', async () => {
      const { selected, clickRow } = renderTable({ itemSelectable: (item: any) => item.name !== 'Cupcake' })

      await clickRow('Gingerbread')
      await clickRow('Ice cream sandwich', ['Shift'])

      expect(selected.value).toEqual(['Gingerbread', 'Ice cream sandwich', 'Eclair'])
    })

    it('should keep the first row when return-object items are recreated', async () => {
      const items = shallowRef(DESSERT_ITEMS)
      const selected = shallowRef<any[]>([])
      render(() => (
        <VDataTable
          v-model={ selected.value }
          headers={ DESSERT_HEADERS }
          items={ items.value }
          returnObject
          showSelect
        />
      ))
      const checkboxes = () => screen.getAllByCSS('tbody .v-selection-control input')

      await userEvent.click(checkboxes()[1])
      items.value = DESSERT_ITEMS.map(item => ({ ...item }))
      await nextTick()
      await userEvent.click(checkboxes()[3], { modifiers: ['Shift'] })

      expect(selected.value).toEqual(DESSERT_ITEMS.slice(1, 4))
    })

    it('should not select a clicked row that is not selectable', async () => {
      const { selected } = renderTable({
        itemSelectable: (item: any) => item.name !== 'Cupcake',
        'onClick:row': (e: MouseEvent, { internalItem, index, toggleSelect }: any) => toggleSelect(internalItem, index, e),
      })

      await userEvent.click(screen.getByText('Ice cream sandwich'))
      await userEvent.click(screen.getByText('Cupcake'), { modifiers: ['Shift'] })
      expect(selected.value).toEqual(['Ice cream sandwich', 'Eclair'])

      await userEvent.click(screen.getByText('Gingerbread'), { modifiers: ['Shift'] })
      expect(selected.value).toEqual(['Ice cream sandwich', 'Eclair', 'Gingerbread'])
    })

    it('should ignore summary rows with the same value as an item', async () => {
      const selected = ref<number[]>([])
      render(() => (
        <VDataTable
          v-model={ selected.value }
          headers={[{ title: 'Name', key: 'name' }]}
          items={[10, 11, 1, 2, 3].map(id => ({ id, name: `Item ${id}`, group: id >= 10 ? 1 : 2 }))}
          groupBy={[{ key: 'group' }]}
          openAll
          showSelect
        >
          {{ 'group-summary': () => <tr class="summary"><td colspan={ 2 }>Summary</td></tr> }}
        </VDataTable>
      ))
      const checkboxes = screen.getAllByCSS('tbody .v-data-table__tr .v-selection-control input')

      await userEvent.click(checkboxes[2])
      await userEvent.click(checkboxes[4], { modifiers: ['Shift'] })
      expect(selected.value).toEqual([1, 2, 3])

      await userEvent.click(checkboxes[0], { modifiers: ['Shift'] })
      expect(selected.value).toEqual([1, 2, 3, 10, 11])
    })

    it('should deselect the range when the clicked row is selected', async () => {
      const { selected, clickRow } = renderTable({
        groupBy: [{ key: 'group', order: 'asc' }],
        openAll: true,
      })
      selected.value = DESSERT_ITEMS.map(item => item.name)
      await nextTick()

      await clickRow('Eclair')
      await clickRow('Lollipop', ['Shift'])

      expect(selected.value).toHaveLength(7)
      expect(selected.value).not.toContain('Cupcake')
    })
  })

  it('should re-render only the rows whose selection or expansion changed', async () => {
    const renders: Record<string, number> = {}
    render(() => (
      <VDataTable headers={ DESSERT_HEADERS } items={ DESSERT_ITEMS } itemValue="name" showSelect showExpand>
        {{
          'item.name': ({ value }) => {
            renders[value] = (renders[value] ?? 0) + 1
            return value
          },
        }}
      </VDataTable>
    ))
    const otherRenders = () => DESSERT_ITEMS.slice(2).map(item => renders[item.name])
    const initial = otherRenders()

    await userEvent.click(screen.getAllByCSS('tbody .v-selection-control input')[0])
    await userEvent.click(screen.getAllByCSS('tbody .v-data-table__td--expanded-row .v-btn')[1])

    expect(screen.getAllByCSS('tbody tr')[0]).toHaveAttribute('data-selected')
    expect(screen.getAllByCSS('tbody tr')[1]).toHaveAttribute('data-expanded')
    expect(otherRenders()).toEqual(initial)
  })

  // https://github.com/vuetifyjs/vuetify/issues/23123
  it('should keep column cells in place when toggling show-select', async () => {
    const showSelect = ref(false)
    render(() => (
      <VDataTable
        headers={ DESSERT_HEADERS }
        items={ DESSERT_ITEMS }
        showSelect={ showSelect.value }
      />
    ))

    const header = screen.getByCSS('thead tr th:first-child')
    const cell = screen.getByCSS('tbody tr:first-child td:first-child')

    showSelect.value = true
    await nextTick()

    expect(screen.getByCSS('thead tr th:nth-child(2)')).toBe(header)
    expect(screen.getByCSS('tbody tr:first-child td:nth-child(2)')).toBe(cell)
  })

  it('with body.append should show correct item count after group is expanded', async () => {
    render(() => (
      <VDataTable
        items={ DESSERT_ITEMS }
        headers={ DESSERT_HEADERS }
        itemsPerPage={ -1 }
        groupBy={[{ key: 'group', order: 'desc' }]}
      >
        {{
          'body.append': ({ items }) => <div id="body-append">{ items.length }</div>,
        }}
      </VDataTable>
    ))

    expect(screen.getByCSS('#body-append')).toHaveTextContent(DESSERT_ITEMS.length)

    await userEvent.click(screen.getByCSS('tr:nth-child(1) > .v-data-table__td > .v-btn'))

    expect(screen.getByCSS('#body-append')).toHaveTextContent(DESSERT_ITEMS.length)
  })

  it('should release a detached cell after replacing the table', async () => {
    const key = shallowRef(1)
    const app = createApp({
      setup: () => () => <VDataTable key={ key.value } items={ DESSERT_ITEMS } />,
    })
    const container = document.createElement('div')
    app.use(createVuetify())
    app.mount(container)

    const cell = new WeakRef(container.querySelector('td')!)
    key.value++
    await nextTick()
    app.unmount()

    await expect.poll(async () => {
      await cdp().send('HeapProfiler.collectGarbage')
      return !!cell.deref()
    }, { timeout: 7000 }).toBe(false)
  })

  describe('sort', () => {
    it('should sort by sortBy', async () => {
      render(() => (
        <VDataTable
          items={ DESSERT_ITEMS }
          headers={ DESSERT_HEADERS }
          itemsPerPage={ 10 }
          sortBy={[{ key: 'fat', order: 'asc' }]}
        />
      ))

      expect(screen.getAllByCSS('thead .v-data-table__td')[2]).toHaveClass('v-data-table__th--sorted')

      let actualFat = screen.getAllByCSS('tbody td:nth-child(3)')
        .map(row => Number(row.textContent))

      let expectedFat = DESSERT_ITEMS.map(d => d.fat).toSorted((a, b) => a - b)
      expect(actualFat).toEqual(expectedFat)

      await userEvent.keyboard('{tab}{tab}{tab}{enter}')

      expect(screen.getAllByCSS('thead .v-data-table__td')[2]).toHaveClass('v-data-table__th--sorted')

      actualFat = screen.getAllByCSS('tbody td:nth-child(3)')
        .map(row => Number(row.textContent))

      expectedFat = DESSERT_ITEMS.map(d => d.fat).toSorted((a, b) => b - a)
      expect(actualFat).toEqual(expectedFat)
    })

    it('should prefer header initialSortOrder over the table prop', async () => {
      render(() => (
        <VDataTable
          items={ DESSERT_ITEMS }
          headers={[
            { title: 'Calories', key: 'calories', initialSortOrder: 'desc' },
            { title: 'Fat', key: 'fat' },
          ]}
          initialSortOrder="asc"
        />
      ))

      const calories = screen.getByRole('columnheader', { name: 'Calories' })
      const fat = screen.getByRole('columnheader', { name: 'Fat' })

      await userEvent.click(page.getByRole('columnheader', { name: 'Calories' }))
      expect(calories).toHaveAttribute('aria-sort', 'descending')

      await userEvent.click(page.getByRole('columnheader', { name: 'Fat' }))
      expect(fat).toHaveAttribute('aria-sort', 'ascending')
    })

    it('should sort by groupBy and sortBy', async () => {
      render(() => (
        <VDataTable
          items={ DESSERT_ITEMS }
          headers={ DESSERT_HEADERS }
          itemsPerPage={ 10 }
          groupBy={[{ key: 'group', order: 'desc' }]}
          sortBy={[{ key: 'calories', order: 'desc' }]}
        />
      ))

      const actualGroup = screen.getAllByCSS('tr.v-data-table-group-header-row .v-data-table__td button + span')
        .map(row => Number(row.textContent))

      const expectedGroup = [...new Set(DESSERT_ITEMS.map(d => d.group))].sort((a, b) => b - a)
      expect(actualGroup).toEqual(expectedGroup)

      await userEvent.click(screen.getAllByCSS('.v-data-table-group-header-row button')[0])

      const actualCalories = screen.getAllByCSS('.v-data-table__tr td:nth-child(3)')
        .map(row => Number(row.textContent))

      const expectedCalories = DESSERT_ITEMS.filter(d => d.group === 3).map(d => d.calories).sort((a, b) => b - a)
      expect(actualCalories).toEqual(expectedCalories)
    })

    // https://github.com/vuetifyjs/vuetify/issues/20046
    it('should sort by groupBy while sort is disabled', async () => {
      render(() => (
        <VDataTable
          items={ DESSERT_ITEMS }
          headers={ DESSERT_HEADERS }
          itemsPerPage={ 10 }
          groupBy={[{ key: 'group', order: 'desc' }]}
          sortBy={[{ key: 'calories', order: 'desc' }]}
          disableSort
        />
      ))

      const actualGroup = screen.getAllByCSS('tr.v-data-table-group-header-row .v-data-table__td button + span')
        .map(row => Number(row.textContent))

      const expectedGroup = [...new Set(DESSERT_ITEMS.map(d => d.group))].sort((a, b) => b - a)
      expect(actualGroup).toEqual(expectedGroup)

      await userEvent.click(screen.getAllByCSS('.v-data-table-group-header-row button')[0])

      const actualCalories = screen.getAllByCSS('.v-data-table__tr td:nth-child(3)')
        .map(row => Number(row.textContent))

      const expectedCalories = DESSERT_ITEMS.filter(d => d.group === 3).map(d => d.calories)
      expect(actualCalories).toEqual(expectedCalories)
    })
  })

  showcase({ stories })
})
