// Utilities
import { move } from '../move'
import { between, depthRange, flatten, height, into, subtreeKeys } from '../tree'

interface Node { id: string, children?: Node[] }

const access = {
  key: (item: Node) => item.id,
  children: (item: Node) => item.children,
  withChildren: (item: Node, children: Node[]) => ({ ...item, children }),
}

function tree (): Node[] {
  return [
    {
      id: 'a',
      children: [
        { id: 'a1' },
        { id: 'a2', children: [{ id: 'a2x' }] },
      ],
    },
    { id: 'b', children: [] },
    { id: 'c' },
  ]
}

function ids (items: Node[]): any[] {
  return items.map(item => item.children ? [item.id, ids(item.children)] : item.id)
}

function drop (items: Node[], keys: string[], slot: number, depth: number) {
  const rows = flatten(items, access)
  const excluded = subtreeKeys(rows, new Set(keys))
  const target = between(rows, slot, depth, excluded)
  return ids(move(items, new Set(keys), target, access)!)
}

describe('sortable tree', () => {
  // rows: a(0) a1(1) a2(1) a2x(2) b(0) c(0)

  it('clamps depth to what the neighbours allow', () => {
    const rows = flatten(tree(), access)
    expect(depthRange(rows, 1, new Set())).toStrictEqual([1, 1])
    expect(depthRange(rows, 4, new Set())).toStrictEqual([0, 2])
    expect(depthRange(rows, 6, new Set())).toStrictEqual([0, 0])
  })

  it('moves within the same parent', () => {
    expect(drop(tree(), ['a1'], 4, 1)).toStrictEqual([['a', [['a2', ['a2x']], 'a1']], ['b', []], 'c'])
  })

  it('moves to a shallower level after a nested block', () => {
    expect(drop(tree(), ['c'], 4, 0)).toStrictEqual([['a', ['a1', ['a2', ['a2x']]]], 'c', ['b', []]])
    expect(drop(tree(), ['c'], 4, 1)).toStrictEqual([['a', ['a1', ['a2', ['a2x']], 'c']], ['b', []]])
    expect(drop(tree(), ['c'], 4, 2)).toStrictEqual([['a', ['a1', ['a2', ['a2x', 'c']]]], ['b', []]])
  })

  it('moves a subtree with its children and never into itself', () => {
    const rows = flatten(tree(), access)
    const excluded = subtreeKeys(rows, new Set(['a2']))
    expect([...excluded]).toStrictEqual(['a2', 'a2x'])
    expect(drop(tree(), ['a2'], 6, 0)).toStrictEqual([['a', ['a1']], ['b', []], 'c', ['a2', ['a2x']]])
  })

  it('nests under an empty folder and drops into a row', () => {
    expect(drop(tree(), ['c'], 5, 1)).toStrictEqual([['a', ['a1', ['a2', ['a2x']]]], ['b', ['c']]])

    const rows = flatten(tree(), access)
    const target = into(rows, 0, access, new Set(['c']))
    expect(ids(move(tree(), new Set(['c']), target, access)!)).toStrictEqual([['a', ['a1', ['a2', ['a2x']], 'c']], ['b', []]])
  })

  it('moves several items keeping their order', () => {
    expect(drop(tree(), ['c', 'a1'], 0, 0)).toStrictEqual(['a1', 'c', ['a', [['a2', ['a2x']]]], ['b', []]])
  })

  it('treats collapsed folders as rows without visible children', () => {
    const rows = flatten(tree(), { ...access, isOpen: key => key !== 'a' })
    expect(rows.map(r => r.key)).toStrictEqual(['a', 'b', 'c'])
    expect(depthRange(rows, 1, new Set())).toStrictEqual([0, 0])
  })

  it('measures subtree height for depth limits', () => {
    expect(height(tree()[0], access)).toBe(3)
    expect(height(tree()[2], access)).toBe(1)
  })

  it('returns null when a neighbour disappeared', () => {
    expect(move(tree(), new Set(['c']), { parent: null, before: 'gone', after: null }, access)).toBeNull()
    expect(move(tree(), new Set(['c']), { parent: 'gone', before: null, after: null }, access)).toBeNull()
  })

  it('keeps untouched branches by reference', () => {
    const items = tree()
    const result = move(items, new Set(['c']), { parent: null, before: 'a', after: null }, access)!
    expect(result[1]).toBe(items[0])
  })
})
