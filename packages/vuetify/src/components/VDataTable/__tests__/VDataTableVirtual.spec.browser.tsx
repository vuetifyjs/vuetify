// Utilities
import { render, screen, scroll, userEvent, wait, waitIdle } from '@test'
import { ref } from 'vue'
import { VDataTableVirtual } from '..'

const DESSERT_HEADERS = [
  { title: 'Dessert (100g serving)', key: 'name' },
  { title: 'Calories', key: 'calories' },
  { title: 'Fat (g)', key: 'fat' },
  { title: 'Carbs (g)', key: 'carbs' },
  { title: 'Protein (g)', key: 'protein' },
  { title: 'Iron (%)', key: 'iron' },
]

const DESSERT_ITEMS = [
  { name: 'Frozen Yogurt', calories: 159, fat: 6.0, carbs: 24, protein: 4.0, iron: '1%' },
  { name: 'Ice cream sandwich', calories: 237, fat: 9.0, carbs: 37, protein: 4.3, iron: '1%' },
  { name: 'Eclair', calories: 262, fat: 16.0, carbs: 23, protein: 6.0, iron: '7%' },
  { name: 'Cupcake', calories: 305, fat: 3.7, carbs: 67, protein: 4.3, iron: '8%' },
  { name: 'Gingerbread', calories: 356, fat: 16.0, carbs: 49, protein: 3.9, iron: '16%' },
  { name: 'Jelly bean', calories: 375, fat: 0.0, carbs: 94, protein: 0.0, iron: '0%' },
  { name: 'Lollipop', calories: 392, fat: 0.2, carbs: 98, protein: 0, iron: '2%' },
  { name: 'Honeycomb', calories: 408, fat: 3.2, carbs: 87, protein: 6.5, iron: '45%' },
  { name: 'Donut', calories: 452, fat: 25.0, carbs: 51, protein: 4.9, iron: '22%' },
  { name: 'KitKat', calories: 518, fat: 26.0, carbs: 65, protein: 7, iron: '6%' },
]

const VIRTUAL_ITEMS = Array.from({ length: 50 }, (_, i) => ({ id: String(i), name: `Item ${i}` }))
const VIRTUAL_HEADERS = [{ title: 'Name', key: 'name' }]

describe('VDataTableVirtual', () => {
  it('should render only visible items', async () => {
    const items = [...new Array(10)].reduce(curr => {
      curr.push(...DESSERT_ITEMS)
      return curr
    }, [])

    render(() => (
      <VDataTableVirtual items={ items } headers={ DESSERT_HEADERS } height={ 500 } />
    ))

    const rows = screen.getAllByRole('row')
    expect(rows.length).toBeLessThan(items.length)
    await expect.element(rows[0]).not.toHaveStyle({ height: '0px' })
    await expect.element(rows[rows.length - 1]).toHaveStyle({ height: '0px' })
  })

  describe('keeps visible rows in place when items change', () => {
    type Row = { id: string, height: number }

    it.each([
      ['prepending', (rows: Row[]) => [...['a', 'b', 'c'].map(id => ({ id, height: 72 })), ...rows]],
      ['removing from the start', (rows: Row[]) => rows.slice(3)],
      ['refreshing every object', (rows: Row[]) => rows.map(row => ({ ...row }))],
    ])('%s', async (_, change) => {
      const items = ref<Row[]>(Array.from({ length: 80 }, (_, i) => ({ id: String(i), height: i >= 30 && i < 50 ? 160 : 40 })))

      render(() => (
        <VDataTableVirtual
          items={ items.value }
          headers={[{ title: 'ID', key: 'id' }]}
          height={ 400 }
          expanded={['33']}
        >
          {{
            'item.id': ({ item }: { item: Row }) => <div style={{ height: `${item.height}px` }}>{ item.id }</div>,
            'expanded-row': () => <tr><td style="height: 100px">details</td></tr>,
          }}
        </VDataTableVirtual>
      ))

      const root = document.querySelector('.v-table__wrapper') as HTMLElement
      for (let top = 300; top <= 2400; top += 300) {
        await scroll({ top }, root)
      }
      await waitIdle()

      const anchor = screen.getByText('38')
      const top = anchor.getBoundingClientRect().top

      items.value = change(items.value)
      await waitIdle()
      await waitIdle()

      expect(screen.getByText('38').getBoundingClientRect().top).toBeCloseTo(top, 0)
    })
  })

  it('should reserve expanded-row height after scrolling out of view', async () => {
    const expanded = ref<string[]>([])

    render(() => (
      <VDataTableVirtual
        items={ VIRTUAL_ITEMS }
        headers={ VIRTUAL_HEADERS }
        itemValue="id"
        height={ 300 }
        itemHeight={ 48 }
        showExpand
        expanded={ expanded.value }
        onUpdate:expanded={ v => (expanded.value = v) }
      >
        {{
          'expanded-row': () => (
            <tr><td colspan={ 2 } style="height: 200px">details</td></tr>
          ),
        }}
      </VDataTableVirtual>
    ))

    const wrapper = document.querySelector('.v-table__wrapper') as HTMLElement
    await wait(150)
    const collapsedHeight = wrapper.scrollHeight

    expanded.value = ['0']
    await wait(250)
    expect(wrapper.scrollHeight).toBeGreaterThan(collapsedHeight + 150)

    wrapper.scrollTop = wrapper.scrollHeight
    await wait(250)
    expect(wrapper.scrollHeight).toBeGreaterThan(collapsedHeight + 150)
  })

  it('should release expanded-row height on collapse', async () => {
    render(() => (
      <VDataTableVirtual
        items={ VIRTUAL_ITEMS }
        headers={ VIRTUAL_HEADERS }
        itemValue="id"
        height={ 300 }
        itemHeight={ 48 }
        showExpand
      >
        {{
          'expanded-row': () => (
            <tr><td colspan={ 2 } style="height: 200px">details</td></tr>
          ),
        }}
      </VDataTableVirtual>
    ))

    const wrapper = document.querySelector('.v-table__wrapper') as HTMLElement
    await wait(150)
    const collapsedHeight = wrapper.scrollHeight

    const toggle = (await screen.findAllByCSS('.v-btn--icon'))[0]
    await userEvent.click(toggle)
    await wait(250)
    expect(wrapper.scrollHeight).toBeGreaterThan(collapsedHeight + 150)

    await userEvent.click(toggle)
    await wait(250)
    expect(wrapper.scrollHeight).toBeLessThan(collapsedHeight + 150)
  })

  it('should measure expanded slot without inflating collapsed rows', async () => {
    render(() => (
      <VDataTableVirtual
        items={ VIRTUAL_ITEMS }
        headers={ VIRTUAL_HEADERS }
        itemValue="id"
        height={ 300 }
        itemHeight={ 48 }
        showExpand
        expandTransition={ false }
      >
        {{
          expanded: () => <div style="height: 200px">details</div>,
        }}
      </VDataTableVirtual>
    ))

    const wrapper = document.querySelector('.v-table__wrapper') as HTMLElement
    await wait(150)
    const rowHeight = screen.getAllByCSS('tbody tr')[1].getBoundingClientRect().height
    const collapsedHeight = wrapper.scrollHeight
    expect(collapsedHeight).toBeLessThan(50 * rowHeight + 200)

    const toggle = (await screen.findAllByCSS('.v-btn--icon'))[0]
    await userEvent.click(toggle)
    await wait(250)
    expect(wrapper.scrollHeight).toBeGreaterThan(collapsedHeight + 150)

    wrapper.scrollTop = wrapper.scrollHeight
    await wait(250)
    expect(wrapper.scrollHeight).toBeGreaterThan(collapsedHeight + 150)
  })

  it('should survive expanded rows being added and removed', async () => {
    const errors: any[] = []
    const onError = (e: any) => errors.push(e.error ?? e.reason ?? e)
    window.addEventListener('error', onError)
    window.addEventListener('unhandledrejection', onError)

    const items = ref(Array.from({ length: 30 }, (_, i) => ({
      id: String(i),
      name: `Group ${i}`,
      children: [{ id: `${i}-a` }, { id: `${i}-b` }],
    })))

    render(() => (
      <VDataTableVirtual
        items={ items.value }
        headers={ VIRTUAL_HEADERS }
        itemValue="id"
        height={ 300 }
        itemHeight={ 48 }
        showExpand
      >
        {{
          'expanded-row': ({ item }) => (
            <>
              { item.children.map(child => (
                <tr key={ child.id }>
                  <td colspan={ 2 } style="height: 40px">
                    <button class="remove" onClick={ () => item.children.splice(item.children.indexOf(child), 1) }>x</button>
                  </td>
                </tr>
              ))}
              <tr>
                <td colspan={ 2 } style="height: 40px">
                  <button class="add" onClick={ () => item.children.push({ id: `${item.id}-${item.children.length}` }) }>+</button>
                </td>
              </tr>
            </>
          ),
        }}
      </VDataTableVirtual>
    ))

    const wrapper = document.querySelector('.v-table__wrapper') as HTMLElement
    await wait(150)
    const collapsedHeight = wrapper.scrollHeight

    const toggles = await screen.findAllByCSS('.v-btn--icon')
    await userEvent.click(toggles[0])
    await userEvent.click(toggles[1])
    // 2 groups × (2 children + add row) × 40px
    await expect.poll(() => wrapper.scrollHeight).toBe(collapsedHeight + 240)

    for (const add of await screen.findAllByCSS('.add')) {
      await userEvent.click(add)
    }
    await expect.poll(() => wrapper.scrollHeight).toBe(collapsedHeight + 320)

    for (let remaining = 5; remaining >= 2; remaining--) {
      await userEvent.click((await screen.findAllByCSS('.remove'))[0])
      await expect.poll(() => document.querySelectorAll('.remove')).toHaveLength(remaining)
    }
    await expect.poll(() => wrapper.scrollHeight).toBe(collapsedHeight + 160)

    window.removeEventListener('error', onError)
    window.removeEventListener('unhandledrejection', onError)
    expect(errors).toEqual([])
  })

  it('should select a range across groups after scrolling', async () => {
    const items = Array.from({ length: 60 }, (_, i) => ({ id: i, name: `Item ${i}`, group: Math.floor(i / 10) }))
    const selected = ref<number[]>([])
    render(() => (
      <VDataTableVirtual
        v-model={ selected.value }
        items={ items }
        headers={ VIRTUAL_HEADERS }
        groupBy={[{ key: 'group' }]}
        openAll
        height={ 400 }
        itemHeight={ 48 }
        showSelect
      />
    ))

    async function clickRow (name: string, modifiers?: 'Shift'[]) {
      const row = () => screen.queryAllByCSS('tbody tr').find(row => row.textContent?.trim().endsWith(name))
      await expect.poll(row).toBeTruthy()
      await userEvent.click(row()!.querySelector('.v-selection-control input')!, { modifiers })
    }

    await clickRow('Item 2')
    await scroll({ top: 19 * 48 }, screen.getByCSS('.v-table__wrapper'))
    await clickRow('Item 21', ['Shift'])

    expect(selected.value).toEqual(Array.from({ length: 20 }, (_, i) => i + 2))
  })
})
