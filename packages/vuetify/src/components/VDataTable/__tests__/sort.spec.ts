// Composables
import { createHeaders } from '../composables/headers'
import { transformItems as _transformItems } from '../composables/items'
import { sortItems as _sortItems } from '../composables/sort'

// Utilities
import { mount } from '@vue/test-utils'

// Types
import type { SortItem } from '../composables/sort'
import type { DataTableCompareFunction, DataTableHeader, DataTableItem } from '@/components/VDataTable/types'

function transformItems (items: any[], headers?: DataTableHeader[]) {
  let _items: DataTableItem[]
  mount({
    setup () {
      const { columns } = createHeaders({ items, headers })
      _items = _transformItems({} as any, items, columns.value)
      return () => {}
    },
  })
  return _items!
}

function sortItems (
  items: any[],
  sortBy: SortItem[],
  sortFunctions?: Record<string, DataTableCompareFunction>,
  sortRawFunctions?: Record<string, DataTableCompareFunction>,
) {
  return _sortItems(items, sortBy, 'en', {
    sortFunctions,
    sortRawFunctions,
    transform: item => item.columns,
  })
}

describe('VDataTable - sorting', () => {
  it('should sort items by single column', () => {
    const items = transformItems([
      { string: 'foo', number: 1 },
      { string: 'bar', number: 2 },
      { string: 'baz', number: 4 },
      { string: 'fizzbuzz', number: 3 },
    ])

    expect(
      sortItems(items, [{ key: 'string', order: 'asc' }])
        .map(i => i.raw)
    ).toStrictEqual([
      { string: 'bar', number: 2 },
      { string: 'baz', number: 4 },
      { string: 'fizzbuzz', number: 3 },
      { string: 'foo', number: 1 },
    ])

    expect(
      sortItems(items, [{ key: 'string', order: 'desc' }])
        .map(i => i.raw)
    ).toStrictEqual([
      { string: 'foo', number: 1 },
      { string: 'fizzbuzz', number: 3 },
      { string: 'baz', number: 4 },
      { string: 'bar', number: 2 },
    ])

    expect(
      sortItems(items, [{ key: 'number', order: 'asc' }])
        .map(i => i.raw)
    ).toStrictEqual([
      { string: 'foo', number: 1 },
      { string: 'bar', number: 2 },
      { string: 'fizzbuzz', number: 3 },
      { string: 'baz', number: 4 },
    ])

    expect(
      sortItems(items, [{ key: 'number', order: 'desc' }])
        .map(i => i.raw)
    ).toStrictEqual([
      { string: 'baz', number: 4 },
      { string: 'fizzbuzz', number: 3 },
      { string: 'bar', number: 2 },
      { string: 'foo', number: 1 },
    ])

    expect(
      sortItems(items, [{ key: 'number', order: 'asc' }], { number: (a, b) => b - a })
        .map(i => i.raw)
    ).toStrictEqual([
      { string: 'baz', number: 4 },
      { string: 'fizzbuzz', number: 3 },
      { string: 'bar', number: 2 },
      { string: 'foo', number: 1 },
    ])

    expect(
      sortItems(items, [{ key: 'number', order: 'desc' }], { number: (a, b) => b - a })
        .map(i => i.raw)
    ).toStrictEqual([
      { string: 'foo', number: 1 },
      { string: 'bar', number: 2 },
      { string: 'fizzbuzz', number: 3 },
      { string: 'baz', number: 4 },
    ])
  })

  it('should sort items with deep structure', () => {
    const items = transformItems([
      { foo: { bar: { baz: 3 } } },
      { foo: { bar: { baz: 1 } } },
      { foo: { bar: { baz: 2 } } },
    ], [{ key: 'foo.bar.baz' }])

    expect(
      sortItems(items, [{ key: 'foo.bar.baz', order: 'asc' }])
        .map(i => i.raw)
    ).toStrictEqual([
      { foo: { bar: { baz: 1 } } },
      { foo: { bar: { baz: 2 } } },
      { foo: { bar: { baz: 3 } } },
    ])
  })

  it('should sort items by multiple columns', () => {
    const items = transformItems([
      { string: 'foo', number: 1 },
      { string: 'bar', number: 3 },
      { string: 'baz', number: 2 },
      { string: 'baz', number: 1 },
    ])

    expect(
      sortItems(items, [{ key: 'string', order: 'asc' }, { key: 'number', order: 'asc' }])
        .map(i => i.raw)
    ).toStrictEqual([
      { string: 'bar', number: 3 },
      { string: 'baz', number: 1 },
      { string: 'baz', number: 2 },
      { string: 'foo', number: 1 },
    ])

    // { string: 'foo', number: 1 },
    // { string: 'bar', number: 3 },
    // { string: 'baz', number: 2 },
    // { string: 'baz', number: 1 },

    // { string: 'bar', number: 3 },
    // { string: 'baz', number: 2 },
    // { string: 'baz', number: 1 },
    // { string: 'foo', number: 1 },

    expect(
      sortItems(items, [{ key: 'string', order: 'desc' }, { key: 'number', order: 'asc' }])
        .map(i => i.raw)
    ).toStrictEqual([
      { string: 'foo', number: 1 },
      { string: 'baz', number: 1 },
      { string: 'baz', number: 2 },
      { string: 'bar', number: 3 },
    ])

    expect(
      sortItems(items, [{ key: 'string', order: 'asc' }, { key: 'number', order: 'desc' }])
        .map(i => i.raw)
    ).toStrictEqual([
      { string: 'bar', number: 3 },
      { string: 'baz', number: 2 },
      { string: 'baz', number: 1 },
      { string: 'foo', number: 1 },
    ])

    expect(
      sortItems(items, [{ key: 'string', order: 'desc' }, { key: 'number', order: 'desc' }])
        .map(i => i.raw)
    ).toStrictEqual([
      { string: 'foo', number: 1 },
      { string: 'baz', number: 2 },
      { string: 'baz', number: 1 },
      { string: 'bar', number: 3 },
    ])

    expect(
      sortItems(items, [{ key: 'number', order: 'asc' }, { key: 'string', order: 'asc' }])
        .map(i => i.raw)
    ).toStrictEqual([
      { string: 'baz', number: 1 },
      { string: 'foo', number: 1 },
      { string: 'baz', number: 2 },
      { string: 'bar', number: 3 },
    ])

    expect(
      sortItems(items, [{ key: 'number', order: 'desc' }, { key: 'string', order: 'asc' }])
        .map(i => i.raw)
    ).toStrictEqual([
      { string: 'bar', number: 3 },
      { string: 'baz', number: 2 },
      { string: 'baz', number: 1 },
      { string: 'foo', number: 1 },
    ])

    expect(
      sortItems(items, [{ key: 'number', order: 'asc' }, { key: 'string', order: 'desc' }])
        .map(i => i.raw)
    ).toStrictEqual([
      { string: 'foo', number: 1 },
      { string: 'baz', number: 1 },
      { string: 'baz', number: 2 },
      { string: 'bar', number: 3 },
    ])

    expect(
      sortItems(items, [{ key: 'number', order: 'desc' }, { key: 'string', order: 'desc' }])
        .map(i => i.raw)
    ).toStrictEqual([
      { string: 'bar', number: 3 },
      { string: 'baz', number: 2 },
      { string: 'foo', number: 1 },
      { string: 'baz', number: 1 },
    ])

    expect(
      sortItems(items, [{ key: 'string', order: 'asc' }, { key: 'number', order: 'asc' }], { number: (a, b) => b - a })
        .map(i => i.raw)
    ).toStrictEqual([
      { string: 'bar', number: 3 },
      { string: 'baz', number: 2 },
      { string: 'baz', number: 1 },
      { string: 'foo', number: 1 },
    ])

    expect(
      sortItems(items, [{ key: 'number', order: 'asc' }, { key: 'string', order: 'asc' }], { number: (a, b) => b - a })
        .map(i => i.raw)
    ).toStrictEqual([
      { string: 'bar', number: 3 },
      { string: 'baz', number: 2 },
      { string: 'baz', number: 1 },
      { string: 'foo', number: 1 },
    ])
  })

  it.each([
    ['empty values', null, ''],
    ['numeric strings', '1.5', '1.50'],
    ['unicode forms', 'Caf\u00e9', 'Cafe\u0301'],
  ])('should sort by the next column when %s are equal', (_, first, second) => {
    const items = transformItems([
      { value: first, number: 3 },
      { value: second, number: 1 },
      { value: first, number: 2 },
    ])

    const ascending = sortItems(items, [{ key: 'value', order: 'asc' }, { key: 'number', order: 'asc' }])
    const descending = sortItems(items, [{ key: 'value', order: 'asc' }, { key: 'number', order: 'desc' }])

    expect(ascending.map(i => i.raw.number)).toStrictEqual([1, 2, 3])
    expect(descending.map(i => i.raw.number)).toStrictEqual([3, 2, 1])
  })

  it('should sort dates, numeric strings and raw values', () => {
    const items = transformItems([
      { date: new Date(2024, 0, 10), number: '10', string: 'low' },
      { date: new Date(2023, 5, 4), number: '9', string: 'high' },
      { date: new Date(2024, 0, 8), number: '100', string: 'medium' },
    ])
    const rank: Record<string, number> = { low: 0, medium: 1, high: 2 }

    const byDate = sortItems(items, [{ key: 'date', order: 'desc' }])
    const byNumber = sortItems(items, [{ key: 'number', order: 'asc' }])
    const byRank = sortItems(items, [{ key: 'string', order: 'desc' }], undefined, {
      string: (a, b) => rank[a.string] - rank[b.string],
    })

    expect(byDate.map(i => i.raw.date.getDate())).toStrictEqual([10, 8, 4])
    expect(byNumber.map(i => i.raw.number)).toStrictEqual(['9', '10', '100'])
    expect(byRank.map(i => i.raw.string)).toStrictEqual(['high', 'medium', 'low'])
  })

  it('should sort items with nullable column', () => {
    const items = transformItems([
      { string: 'foo', number: 1 },
      { string: 'bar', number: null },
      { string: 'baz', number: 4 },
      { string: 'fizzbuzz', number: 3 },
      { string: 'foobar', number: 5 },
      { string: 'barbaz', number: undefined },
      { string: 'foobarbuzz', number: '' },
    ])

    expect(
      sortItems(items, [{ key: 'number', order: 'asc' }])
        .map(i => i.raw)
    ).toStrictEqual([
      { string: 'bar', number: null },
      { string: 'barbaz', number: undefined },
      { string: 'foobarbuzz', number: '' },
      { string: 'foo', number: 1 },
      { string: 'fizzbuzz', number: 3 },
      { string: 'baz', number: 4 },
      { string: 'foobar', number: 5 },
    ])

    expect(
      sortItems(items, [{ key: 'number', order: 'desc' }])
        .map(i => i.raw)
    ).toStrictEqual([
      { string: 'foobar', number: 5 },
      { string: 'baz', number: 4 },
      { string: 'fizzbuzz', number: 3 },
      { string: 'foo', number: 1 },
      { string: 'bar', number: null },
      { string: 'barbaz', number: undefined },
      { string: 'foobarbuzz', number: '' },
    ])
  })
})
