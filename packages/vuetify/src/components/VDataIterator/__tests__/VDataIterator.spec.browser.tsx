// Utilities
import { render, screen, userEvent } from '@test'
import { ref } from 'vue'
import { VDataIterator } from '../VDataIterator'

const DESSERT_ITEMS = [
  { name: 'Frozen Yogurt', calories: 159 },
  { name: 'Ice cream sandwich', calories: 237 },
  { name: 'Eclair', calories: 262 },
  { name: 'Cupcake', calories: 305 },
  { name: 'Gingerbread', calories: 356 },
  { name: 'Jelly bean', calories: 375 },
  { name: 'Lollipop', calories: 392 },
  { name: 'Honeycomb', calories: 408 },
  { name: 'Donut', calories: 452 },
  { name: 'KitKat', calories: 518 },
]

describe('VDataIterator', () => {
  it('should render items in the default slot', async () => {
    render(() => (
      <VDataIterator items={ DESSERT_ITEMS } itemsPerPage={ 5 }>
        { ({ groupedItems }) => {
          return groupedItems.map(item => {
            const dataItem = item as {
              raw: { name: string, calories: number }
            }
            return (
              <li>
                { dataItem.raw.name } - { dataItem.raw.calories } calories
              </li>
            )
          })
        }}
      </VDataIterator>
    ))

    const listItems = screen.getAllByRole('listitem')
    expect(listItems).toHaveLength(5)
    await expect.element(listItems[0]).toHaveTextContent('Frozen Yogurt - 159 calories')
    await expect.element(listItems[4]).toHaveTextContent('Gingerbread - 356 calories')
  })

  it('should select a range with shift + click on the displayed page only', async () => {
    const page = ref(1)
    const selected = ref<string[]>([])
    render(() => (
      <VDataIterator
        v-model={ selected.value }
        page={ page.value }
        items={ DESSERT_ITEMS }
        itemValue="name"
        itemsPerPage={ 5 }
      >
        { ({ groupedItems, toggleSelect }) => groupedItems.map((item: any) => (
          <button onClick={ (e: MouseEvent) => toggleSelect(item, undefined, e) }>{ item.value }</button>
        ))}
      </VDataIterator>
    ))

    await userEvent.click(screen.getByText('Ice cream sandwich'))
    await userEvent.click(screen.getByText('Cupcake'), { modifiers: ['Shift'] })
    expect(selected.value).toEqual(['Ice cream sandwich', 'Eclair', 'Cupcake'])

    page.value = 2
    await userEvent.click(await screen.findByText('Honeycomb'), { modifiers: ['Shift'] })
    expect(selected.value).toEqual(['Ice cream sandwich', 'Eclair', 'Cupcake', 'Honeycomb'])
  })
})
