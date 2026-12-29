// Components
import { VDataTable } from '../VDataTable'
import { VDataTableServer } from '../VDataTableServer'
import { VDataTableVirtual } from '../VDataTableVirtual'
import { VLocaleProvider } from '@/components/VLocaleProvider'

// Utilities
import { render, screen, userEvent } from '@test'
import { nextTick, ref } from 'vue'

const HEADERS = [
  { title: 'Dessert', key: 'name', width: 180, minWidth: 100, maxWidth: 300 },
  { title: 'Calories', key: 'calories', width: 120 },
  { title: 'Protein', key: 'protein', width: 120, resizable: false },
]

const ITEMS = [
  { name: 'Frozen Yogurt', calories: 159, protein: 4.0 },
  { name: 'Ice cream sandwich', calories: 237, protein: 4.3 },
  { name: 'Eclair', calories: 262, protein: 6.0 },
]

function dispatchPointerEvent (target: EventTarget, type: string, clientX: number) {
  target.dispatchEvent(new PointerEvent(type, {
    bubbles: true,
    cancelable: true,
    button: 0,
    clientX,
    pointerId: 1,
  }))
}

describe('VDataTable resizable columns', () => {
  it('renders resizer handles only for eligible columns when enabled', async () => {
    const groupedHeaders = [
      {
        title: 'Nutrition',
        key: 'nutrition',
        children: [
          { title: 'Calories', key: 'calories', width: 120 },
          { title: 'Protein', key: 'protein', width: 120, resizable: false },
        ],
      },
      { title: 'Dessert', key: 'name', width: 180 },
    ]

    const resizable = ref(false)

    render(() => (
      <VDataTable
        headers={ groupedHeaders }
        items={ ITEMS }
        showSelect
        showExpand
        resizableColumns={ resizable.value }
      />
    ))

    expect(screen.queryAllByCSS('.v-data-table__resizer')).toHaveLength(0)

    resizable.value = true
    await nextTick()

    const resizers = screen.queryAllByCSS('.v-data-table__resizer')
    expect(resizers).toHaveLength(2)
    expect(resizers[0].getAttribute('aria-label')).toContain('Dessert')
    expect(resizers[1].getAttribute('aria-label')).toContain('Calories')
  })

  it('resizes via pointer drag, clamps bounds, emits updates, and does not sort', async () => {
    const columnWidths = ref<Record<string, number>>({})
    const sortBy = ref<any[]>([])

    render(() => (
      <div style="width: 480px">
        <VDataTable
          headers={ HEADERS }
          items={ ITEMS }
          resizableColumns
          v-model:columnWidths={ columnWidths.value }
          v-model:sortBy={ sortBy.value }
        />
      </div>
    ))

    const resizer = screen.getByCSS('.v-data-table__resizer[aria-label="Resize Dessert column"]')
    const headerCell = resizer.closest('th')!
    const startRect = headerCell.getBoundingClientRect()

    dispatchPointerEvent(resizer, 'pointerdown', startRect.right)
    dispatchPointerEvent(window, 'pointermove', startRect.right + 40)
    await nextTick()

    expect(columnWidths.value.name).toBe(Math.round(startRect.width) + 40)
    expect(headerCell.style.width).toBe(`${columnWidths.value.name}px`)

    dispatchPointerEvent(window, 'pointermove', startRect.right + 400)
    await nextTick()
    expect(columnWidths.value.name).toBe(300)

    dispatchPointerEvent(window, 'pointermove', startRect.right - 400)
    await nextTick()
    expect(columnWidths.value.name).toBe(100)

    dispatchPointerEvent(window, 'pointerup', startRect.right - 400)
    headerCell.click()
    await nextTick()
    expect(sortBy.value).toHaveLength(0)
  })

  it('resets width on double-click and supports keyboard resizing', async () => {
    const columnWidths = ref<Record<string, number>>({ name: 220 })
    const sortBy = ref<any[]>([])

    render(() => (
      <VDataTable
        headers={ HEADERS }
        items={ ITEMS }
        resizableColumns
        v-model:columnWidths={ columnWidths.value }
        v-model:sortBy={ sortBy.value }
      />
    ))

    const resizer = screen.getByCSS('.v-data-table__resizer[aria-label="Resize Dessert column"]')
    resizer.focus()

    await userEvent.keyboard('{ArrowRight}')
    expect(columnWidths.value.name).toBe(230)

    await userEvent.keyboard('{Shift>}{ArrowLeft}{/Shift}')
    expect(columnWidths.value.name).toBe(205)
    expect(sortBy.value).toHaveLength(0)

    await userEvent.dblClick(resizer)
    expect(columnWidths.value.name).toBeUndefined()
  })

  it('inverts keyboard resize direction in RTL mode', async () => {
    const columnWidths = ref<Record<string, number>>({ name: 180 })

    render(() => (
      <VLocaleProvider rtl>
        <VDataTable
          headers={ HEADERS }
          items={ ITEMS }
          resizableColumns
          v-model:columnWidths={ columnWidths.value }
        />
      </VLocaleProvider>
    ))

    const resizer = screen.getByCSS('.v-data-table__resizer[aria-label="Resize Dessert column"]')
    resizer.focus()

    await userEvent.keyboard('{ArrowLeft}')
    expect(columnWidths.value.name).toBe(190)

    await userEvent.keyboard('{ArrowRight}')
    expect(columnWidths.value.name).toBe(180)
  })

  it('works with VDataTableServer and VDataTableVirtual and keeps sticky headers sticky', async () => {
    const serverWidths = ref<Record<string, number>>({})
    const virtualWidths = ref<Record<string, number>>({})

    render(() => (
      <>
        <VDataTableServer
          headers={ HEADERS }
          items={ ITEMS }
          itemsLength={ ITEMS.length }
          resizableColumns
          fixedHeader
          height={ 200 }
          v-model:columnWidths={ serverWidths.value }
        />
        <VDataTableVirtual
          headers={ HEADERS }
          items={ ITEMS }
          height={ 200 }
          resizableColumns
          v-model:columnWidths={ virtualWidths.value }
        />
      </>
    ))

    const resizers = screen.queryAllByCSS('.v-data-table__resizer')
    expect(resizers).toHaveLength(4)

    const stickyTh = resizers[0].closest('th')!
    expect(getComputedStyle(stickyTh).position).toBe('sticky')

    resizers[0].focus()
    await userEvent.keyboard('{ArrowRight}')
    expect(serverWidths.value.name).toBe(190)

    resizers[2].focus()
    await userEvent.keyboard('{ArrowRight}')
    expect(virtualWidths.value.name).toBe(190)
  })
})
