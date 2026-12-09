// Utilities
import { clamp } from '@/util'

export interface SortableRow<T = unknown> {
  key: unknown
  item: T
  depth: number
  parent: unknown
  /** can receive children */
  nestable: boolean
  /** children are rendered right after this row, or it has none */
  expanded: boolean
}

export interface SortableTarget {
  parent: unknown
  before: unknown
  after: unknown
  into: unknown
  depth: number
  /** rows index the indicator sits before; for `into` the row index */
  slot: number
}

export interface TreeAccess<T> {
  key: (item: T) => unknown
  children: (item: T) => readonly T[] | undefined
}

export function flatten<T> (
  items: readonly T[],
  access: TreeAccess<T> & { isOpen?: (key: unknown) => boolean },
  depth = 0,
  parent: unknown = null,
  rows: SortableRow<T>[] = [],
) {
  for (const item of items) {
    const key = access.key(item)
    const children = access.children(item)
    const open = !!children?.length && (access.isOpen?.(key) ?? true)
    rows.push({ key, item, depth, parent, nestable: !!children, expanded: !children?.length || open })
    if (open) flatten(children!, access, depth + 1, key, rows)
  }
  return rows
}

/** Keys of the dragged rows plus every visible descendant */
export function subtreeKeys (rows: readonly SortableRow[], keys: ReadonlySet<unknown>) {
  const result = new Set<unknown>()
  let depth = Infinity
  for (const row of rows) {
    if (row.depth <= depth) depth = Infinity
    if (keys.has(row.key) && depth === Infinity) depth = row.depth
    if (depth !== Infinity) result.add(row.key)
  }
  return result
}

function neighbours (rows: readonly SortableRow[], slot: number, excluded: ReadonlySet<unknown>) {
  let prev: SortableRow | undefined
  let next: SortableRow | undefined
  for (let i = slot - 1; i >= 0; i--) {
    if (!excluded.has(rows[i].key)) { prev = rows[i]; break }
  }
  for (let i = slot; i < rows.length; i++) {
    if (!excluded.has(rows[i].key)) { next = rows[i]; break }
  }
  return { prev, next }
}

export function depthRange (rows: readonly SortableRow[], slot: number, excluded: ReadonlySet<unknown>): [number, number] {
  const { prev, next } = neighbours(rows, slot, excluded)
  const max = prev ? prev.depth + (prev.nestable && prev.expanded ? 1 : 0) : 0
  const min = next ? next.depth : 0
  return [Math.min(min, max), max]
}

export function between (rows: readonly SortableRow[], slot: number, depth: number, excluded: ReadonlySet<unknown>): SortableTarget {
  const [min, max] = depthRange(rows, slot, excluded)
  depth = clamp(depth, min, max)

  let parent: unknown = null
  let after: unknown = null
  for (let i = slot - 1; i >= 0; i--) {
    const row = rows[i]
    if (excluded.has(row.key) || row.depth > depth) continue
    if (row.depth === depth && after === null) {
      after = row.key
      parent = row.parent
      break
    }
    if (row.depth === depth - 1) {
      parent = row.key
      break
    }
  }

  const { next } = neighbours(rows, slot, excluded)
  const before = next && next.depth === depth ? next.key : null

  return { parent, before, after, into: null, depth, slot }
}

export function into<T> (
  rows: readonly SortableRow<T>[],
  index: number,
  access: TreeAccess<T>,
  excluded: ReadonlySet<unknown>,
): SortableTarget {
  const row = rows[index]
  const children = (access.children(row.item) ?? []).filter(child => !excluded.has(access.key(child)))
  return {
    parent: row.key,
    before: null,
    after: children.length ? access.key(children.at(-1)!) : null,
    into: row.key,
    depth: row.depth + 1,
    slot: index,
  }
}

export function height<T> (item: T, access: TreeAccess<T>): number {
  const children = access.children(item)
  return 1 + (children?.length ? Math.max(...children.map(child => height(child, access))) : 0)
}

/** Target pointing at where `key` already sits, used to suppress no-op moves */
export function current (rows: readonly SortableRow[], key: unknown, excluded: ReadonlySet<unknown>): SortableTarget | null {
  const index = rows.findIndex(row => row.key === key)
  if (index < 0) return null
  return between(rows, index, rows[index].depth, excluded)
}

export function sameTarget (a: SortableTarget | null, b: SortableTarget | null) {
  return !!a && !!b && a.parent === b.parent && a.before === b.before && a.after === b.after && a.into === b.into
}
