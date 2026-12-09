// Types
import type { TreeAccess } from './tree'

export interface TreeWrite<T> extends TreeAccess<T> {
  /** Copy of `item` with new children; omit for flat lists */
  withChildren?: (item: T, children: T[]) => T
}

export interface Placement {
  parent: unknown
  before: unknown
  after: unknown
}

/** Removes `keys` anywhere in the tree. `removed` keeps visual order. */
export function remove<T> (items: readonly T[], keys: ReadonlySet<unknown>, access: TreeWrite<T>) {
  const removed: T[] = []

  function walk (list: readonly T[]): T[] {
    let changed = false
    const result: T[] = []
    for (const item of list) {
      if (keys.has(access.key(item))) {
        removed.push(item)
        changed = true
        continue
      }
      const children = access.withChildren && access.children(item)
      if (children?.length) {
        const next = walk(children)
        if (next !== children) {
          result.push(access.withChildren!(item, next))
          changed = true
          continue
        }
      }
      result.push(item)
    }
    return changed ? result : list as T[]
  }

  return { items: walk(items), removed }
}

/** Returns `null` when the placement no longer exists in `items` */
export function insert<T> (items: readonly T[], moving: readonly T[], placement: Placement, access: TreeWrite<T>): T[] | null {
  function place (list: readonly T[]) {
    const keys = list.map(access.key)
    let index = placement.before != null ? keys.indexOf(placement.before) : -1
    if (index < 0 && placement.after != null) {
      index = keys.indexOf(placement.after)
      if (index >= 0) index++
    }
    if (index < 0) {
      if (placement.before != null || placement.after != null) return null
      index = list.length
    }
    return [...list.slice(0, index), ...moving, ...list.slice(index)]
  }

  if (placement.parent == null) return place(items)
  if (!access.withChildren) return null

  function walk (list: readonly T[]): readonly T[] {
    for (let i = 0; i < list.length; i++) {
      const item = list[i]
      let next: T | undefined
      if (access.key(item) === placement.parent) {
        const children = place(access.children(item) ?? [])
        if (!children) return list
        next = access.withChildren!(item, children)
      } else {
        const children = access.children(item)
        if (!children?.length) continue
        const updated = walk(children)
        if (updated === children) continue
        next = access.withChildren!(item, updated as T[])
      }
      const copy = list.slice()
      copy[i] = next
      return copy
    }
    return list
  }

  const updated = walk(items)
  return updated === items ? null : updated as T[]
}

/** Same-list move: remove, then insert relative to neighbours that weren't moved */
export function move<T> (items: readonly T[], keys: ReadonlySet<unknown>, placement: Placement, access: TreeWrite<T>) {
  const { items: rest, removed } = remove(items, keys, access)
  if (!removed.length) return null
  return insert(rest, removed, placement, access)
}
