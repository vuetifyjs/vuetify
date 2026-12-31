// Utilities
import { toRaw } from 'vue'
import { isNullOrUndefined } from '@/util'

// Types
import type { SelectStrategy } from '@/composables/nested/selectStrategies.types'

export type { SelectStrategy }

type Selected = Map<unknown, 'on' | 'off' | 'indeterminate'>
type Children = Map<unknown, unknown[]>

function everyLeaf (id: unknown, children: Children, predicate: (leaf: unknown) => boolean): boolean {
  const items = children.get(id)

  return items?.length
    ? items.every(item => everyLeaf(toRaw(item), children, predicate))
    : predicate(id)
}

function getSelectedLeaves (selected: Selected, children: Children) {
  return [...selected.keys()].filter(id => selected.get(id) === 'on' && !children.get(id)?.length)
}

function sortBySelected (ids: Set<unknown>, selected: Selected) {
  // disabled groups are not in the map until their items are loaded from the model
  return [...new Set([...selected.keys(), ...ids])].filter(id => ids.has(id))
}

export const independentSelectStrategy = (mandatory?: boolean): SelectStrategy => {
  const strategy: SelectStrategy = {
    select: ({ id, value, selected }) => {
      id = toRaw(id)

      // When mandatory and we're trying to deselect when id
      // is the only currently selected item then do nothing
      if (mandatory && !value) {
        const on = Array.from(selected.entries())
          .reduce((arr, [key, value]) => {
            if (value === 'on') arr.push(key)
            return arr
          }, [] as unknown[])
        if (on.length === 1 && on[0] === id) return selected
      }

      selected.set(id, value ? 'on' : 'off')

      return selected
    },
    in: (v, children, parents, disabled) => {
      const map = new Map()

      for (const id of (v || [])) {
        strategy.select({
          id,
          value: true,
          selected: map,
          children,
          parents,
          disabled,
        })
      }

      return map
    },
    out: v => {
      const arr = []

      for (const [key, value] of v.entries()) {
        if (value === 'on') arr.push(key)
      }

      return arr
    },
  }

  return strategy
}

export const independentSingleSelectStrategy = (mandatory?: boolean): SelectStrategy => {
  const parentStrategy = independentSelectStrategy(mandatory)

  const strategy: SelectStrategy = {
    select: ({ selected, id, ...rest }) => {
      id = toRaw(id)
      const singleSelected = selected.has(id) ? new Map([[id, selected.get(id)!]]) : new Map()
      return parentStrategy.select({ ...rest, id, selected: singleSelected })
    },
    in: (v, children, parents, disabled) => {
      if (v?.length) {
        return parentStrategy.in(v.slice(0, 1), children, parents, disabled)
      }

      return new Map()
    },
    out: (v, children, parents) => {
      return parentStrategy.out(v, children, parents)
    },
  }

  return strategy
}

export const leafSelectStrategy = (mandatory?: boolean): SelectStrategy => {
  const parentStrategy = independentSelectStrategy(mandatory)

  const strategy: SelectStrategy = {
    select: ({ id, selected, children, ...rest }) => {
      id = toRaw(id)
      if (children.has(id)) return selected

      return parentStrategy.select({ id, selected, children, ...rest })
    },
    in: parentStrategy.in,
    out: parentStrategy.out,
  }

  return strategy
}

export const leafSingleSelectStrategy = (mandatory?: boolean): SelectStrategy => {
  const parentStrategy = independentSingleSelectStrategy(mandatory)

  const strategy: SelectStrategy = {
    select: ({ id, selected, children, ...rest }) => {
      id = toRaw(id)
      if (children.has(id)) return selected

      return parentStrategy.select({ id, selected, children, ...rest })
    },
    in: parentStrategy.in,
    out: parentStrategy.out,
  }

  return strategy
}

export const classicSelectStrategy = (mandatory?: boolean): SelectStrategy => {
  const strategy: SelectStrategy = {
    select: ({ id, value, selected, children, parents, disabled }) => {
      id = toRaw(id)
      const original = new Map(selected)

      const items = [id]

      while (items.length) {
        const item = items.shift()!

        if (!disabled.has(item)) {
          selected.set(toRaw(item), value ? 'on' : 'off')
        }

        if (children.has(item)) {
          items.push(...children.get(item)!)
        }
      }

      let parent = toRaw(parents.get(id))

      while (!isNullOrUndefined(parent)) {
        let everySelected = true
        let noneSelected = true

        for (const child of children.get(parent)!) {
          const cid = toRaw(child)

          if (disabled.has(cid)) continue
          if (selected.get(cid) !== 'on') everySelected = false
          if (selected.has(cid) && selected.get(cid) !== 'off') noneSelected = false
          if (!everySelected && !noneSelected) break
        }

        selected.set(parent, everySelected ? 'on' : noneSelected ? 'off' : 'indeterminate')

        parent = toRaw(parents.get(parent))
      }

      // If mandatory and planned deselect results in no selected
      // items then we can't do it, so return original state
      if (mandatory && !value) {
        const on = Array.from(selected.entries())
          .reduce((arr, [key, value]) => {
            if (value === 'on') arr.push(key)
            return arr
          }, [] as unknown[])
        if (on.length === 0) return original
      }

      return selected
    },
    in: (v, children, parents, disabled) => {
      let map = new Map()

      for (const id of (v || [])) {
        map = strategy.select({
          id,
          value: true,
          selected: map,
          children,
          parents,
          disabled: new Set<unknown>(),
        })
      }

      if (disabled.size) {
        for (const [id, value] of map) {
          if (value !== 'indeterminate') continue

          const isLocked = everyLeaf(id, children, leaf => disabled.has(leaf))
          const isComplete = everyLeaf(id, children, leaf => disabled.has(leaf) || map.get(leaf) === 'on')

          // with nothing left to select, the next click has to deselect
          if (isComplete && !isLocked) map.set(id, 'on')
        }
      }

      return map
    },
    out: (v, children) => {
      const arr = []

      for (const [key, value] of v.entries()) {
        if (value === 'on' && !children.has(key)) arr.push(key)
      }

      return arr
    },
  }

  return strategy
}

export const trunkSelectStrategy = (mandatory?: boolean): SelectStrategy => {
  const parentStrategy = classicSelectStrategy(mandatory)

  const strategy: SelectStrategy = {
    select: parentStrategy.select,
    in: parentStrategy.in,
    out: (v, children, parents) => {
      const complete = new Set<unknown>()

      for (const id of children.keys()) {
        if (!isNullOrUndefined(id) && everyLeaf(id, children, leaf => v.get(leaf) === 'on')) complete.add(id)
      }

      const ids = new Set<unknown>()

      for (let id of getSelectedLeaves(v, children)) {
        while (complete.has(parents.get(id))) id = parents.get(id)
        ids.add(id)
      }

      return sortBySelected(ids, v)
    },
  }

  return strategy
}

export const branchSelectStrategy = (mandatory?: boolean): SelectStrategy => {
  const parentStrategy = classicSelectStrategy(mandatory)

  const strategy: SelectStrategy = {
    select: parentStrategy.select,
    in: (v, children, parents, disabled) => {
      return parentStrategy.in([...v || []].filter(id => !children.has(toRaw(id))), children, parents, disabled)
    },
    out: (v, children, parents) => {
      const ids = new Set<unknown>()

      for (let id of getSelectedLeaves(v, children)) {
        do {
          ids.add(id)
          id = parents.get(id)
        } while (!isNullOrUndefined(id))
      }

      return sortBySelected(ids, v)
    },
  }

  return strategy
}
