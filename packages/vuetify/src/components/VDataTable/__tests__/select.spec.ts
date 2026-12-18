// Composables
import { provideSelection } from '../composables/select'

// Utilities
import { mount } from '@vue/test-utils'
import { reactive, shallowRef } from 'vue'

function setupSelection (values: unknown[]) {
  const items = values.map(value => ({ value, selectable: true }))
  let selection!: ReturnType<typeof provideSelection>

  mount({
    setup () {
      selection = provideSelection(reactive({
        itemValue: 'value',
        modelValue: [],
        selectStrategy: 'page',
        valueComparator: undefined,
        'onUpdate:modelValue': undefined,
      }), { allItems: shallowRef(items), currentPage: items })
      return () => null
    },
  })

  return { items, selection }
}

describe('VDataTable selection', () => {
  it('selects only the matching row when rows have deep-equal values', () => {
    const { items, selection } = setupSelection([{ name: 'a' }, { name: 'a' }])

    selection.select([items[1]], true)

    expect(selection.isSelected(items[1])).toBe(true)
    expect(selection.isSelected(items[0])).toBe(false)
  })

  it('matches object values by deep equality when not identical', () => {
    const { items, selection } = setupSelection([{ id: 1 }, { id: 2 }])

    selection.select([{ value: { id: 2 }, selectable: true }], true)

    expect(selection.isSelected(items[1])).toBe(true)
    expect(selection.isSelected(items[0])).toBe(false)
  })

  it('selects primitive values', () => {
    const { items, selection } = setupSelection([1, 2, 3])

    selection.selectAll(true)
    expect(selection.isSelected(items)).toBe(true)

    selection.select([items[1]], false)
    expect(items.map(item => selection.isSelected(item))).toEqual([true, false, true])
  })
})
