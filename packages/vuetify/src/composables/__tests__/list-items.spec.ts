// Composables
import { useItems } from '../list-items'

// Utilities
import { deepEqual } from '@/util'

describe('list-items', () => {
  const defaults = {
    itemTitle: 'title',
    itemValue: 'value',
    itemType: 'type',
    itemChildren: 'children',
    itemProps: () => ({}),
    returnObject: false,
    valueComparator: deepEqual,
  }

  it('should do nothing to empty array', () => {
    const { items } = useItems({ ...defaults, items: [] })

    expect(items.value).toEqual([])
  })

  it('should support string items', () => {
    const { items } = useItems({ ...defaults, items: ['Foo'] })
    expect(items.value).toEqual([
      {
        type: 'item',
        title: 'Foo',
        value: 'Foo',
        props: {
          title: 'Foo',
          value: 'Foo',
        },
        raw: 'Foo',
      },
    ])
  })

  it('should use title as value if value is missing', () => {
    const { items } = useItems({ ...defaults, items: [{ title: 'Foo' }] })
    expect(items.value).toEqual([
      {
        type: 'item',
        title: 'Foo',
        value: 'Foo',
        props: {
          title: 'Foo',
          value: 'Foo',
        },
        raw: { title: 'Foo' },
      },
    ])
  })

  it('should support custom itemTitle property', () => {
    const { items } = useItems({ ...defaults, itemTitle: 'text', items: [{ text: 'Foo' }] })
    expect(items.value).toEqual([
      {
        type: 'item',
        title: 'Foo',
        value: 'Foo',
        props: {
          title: 'Foo',
          value: 'Foo',
        },
        raw: { text: 'Foo' },
      },
    ])
  })

  it('should keep primitive items as value when itemTitle is a function', () => {
    const { items, transformIn, transformOut } = useItems({ ...defaults, itemTitle: item => `Item ${item}`, items: [1, 'a', false, null] })

    expect(items.value.map(item => item.title)).toEqual(['Item 1', 'Item a', 'Item false', 'Item null'])
    expect(items.value.map(item => item.value)).toEqual([1, 'a', false, null])
    expect(transformOut(transformIn([9]))).toEqual([9])
  })

  it('should use itemValue function for primitive items', () => {
    const { items } = useItems({
      ...defaults,
      itemTitle: item => `Item ${item}`,
      itemValue: item => `value-${item}`,
      items: [1],
    })

    expect(items.value.map(item => item.value)).toEqual(['value-1'])
  })

  it('should support custom itemValue property', () => {
    const { items } = useItems({ ...defaults, itemValue: 'id', items: [{ title: 'Foo', id: 1 }] })
    expect(items.value).toEqual([
      {
        type: 'item',
        title: 'Foo',
        value: 1,
        props: {
          title: 'Foo',
          value: 1,
        },
        raw: { title: 'Foo', id: 1 },
      },
    ])
  })

  it('should support nested items', () => {
    const rawItems = [
      {
        title: 'Foo',
        children: [
          {
            title: 'Bar',
          },
        ],
      },
    ]
    const { items } = useItems({ ...defaults, items: rawItems })
    expect(items.value).toEqual([
      {
        type: 'item',
        title: 'Foo',
        value: 'Foo',
        props: {
          title: 'Foo',
          value: 'Foo',
        },
        children: [
          {
            type: 'item',
            title: 'Bar',
            value: 'Bar',
            props: {
              title: 'Bar',
              value: 'Bar',
            },
            raw: rawItems[0].children[0],
          },
        ],
        raw: rawItems[0],
      },
    ])
  })

  it('should support custom itemChildren property', () => {
    const rawItems = [
      {
        title: 'Foo',
        labels: [
          {
            title: 'Bar',
          },
        ],
      },
    ]
    const { items } = useItems({ ...defaults, itemChildren: 'labels', items: rawItems })
    expect(items.value).toEqual([
      {
        type: 'item',
        title: 'Foo',
        value: 'Foo',
        props: {
          title: 'Foo',
          value: 'Foo',
        },
        children: [
          {
            type: 'item',
            title: 'Bar',
            value: 'Bar',
            props: {
              title: 'Bar',
              value: 'Bar',
            },
            raw: rawItems[0].labels[0],
          },
        ],
        raw: rawItems[0],
      },
    ])
  })

  it('should include itemProps', () => {
    const rawItems = [
      {
        title: 'Foo',
        prop: 1,
      },
      {
        title: 'Bar',
        prop: 2,
      },
    ]
    const { items } = useItems({
      ...defaults,
      itemProps: item => ({ prop: item.prop, status: true }),
      items: rawItems,
    })

    expect(items.value).toEqual([
      {
        type: 'item',
        title: 'Foo',
        value: 'Foo',
        props: {
          title: 'Foo',
          value: 'Foo',
          prop: 1,
          status: true,
        },
        raw: rawItems[0],
      },
      {
        type: 'item',
        title: 'Bar',
        value: 'Bar',
        props: {
          title: 'Bar',
          value: 'Bar',
          prop: 2,
          status: true,
        },
        raw: rawItems[1],
      },
    ])
  })

  it('should return original objects when returnObject is true', () => {
    const { items, transformOut } = useItems({ ...defaults, returnObject: true, items: [{ title: 'Foo', value: 1, status: true }] })
    expect(transformOut(items.value)).toEqual([
      { title: 'Foo', value: 1, status: true },
    ])
  })

  it('should return value when returnObject is false', () => {
    const { items, transformOut } = useItems({ ...defaults, returnObject: false, items: [{ title: 'Foo', value: 1, status: true }] })
    expect(transformOut(items.value)).toEqual([
      1,
    ])
  })
})
