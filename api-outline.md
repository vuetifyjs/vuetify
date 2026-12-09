# Drag & drop sorting — API outline

## Data binding

`items` is not a model on VList, VTreeview or VDataTable, and their `v-model` already means selection. Sorting adds an `update:items` emit, so users bind `v-model:items`.

Sorting only works with the `items` prop. Lists built from slot children use `VSortGroup`.

## Shared props

Defined once in `makeSortableProps`, used by VSortGroup, VList, VTreeview and VDataTable (VDataTable names differ, see below).

| Prop | Type | Default | |
|---|---|---|---|
| `sortable` | `boolean \| 'handle'` | `false` | `true` = whole row starts a drag (touch: long press) |
| `group` | `string` | — | lists with the same group exchange items |
| `can-drop` | `(move: SortableMove) => boolean` | — | sync, runs on hover |
| `drop-position` | `'between' \| 'into' \| 'any'` | `'between'`, VTreeview `'any'` | `'into'` = only onto items (app-sorted file trees) |
| `drop-indicator` | `'line' \| 'placeholder'` | `'line'` | `placeholder` renders a dashed gap shaped like the dragged item and reflows neighbours; not on VVirtualScroll |
| `drop-indicator-size` | `number \| string` | | line: thickness in px; placeholder: size along the axis, px or `%` of the dragged item |
| `before-move` | `(move: SortableMove, items: T[]) => boolean \| Promise<boolean>` | — | `items` = the array as it would be after the move. |

Per-item lock: `sortable: false` in the item's `props` (same mechanism as `disabled` today). Not implemented yet.

Also on VVirtualScroll (`v-model:items` + `sortable`), which keeps working while the dragged row is scrolled out and unmounted.

## Types

```ts
interface SortableMove<T = unknown> {
  items: T[] // the selection when a selected item was grabbed, otherwise one item
  from: SortablePlace<T> // `parent` of the first item; null when it came from another list
  to: SortablePlace<T> & {
    before: T | null
    after: T | null
    into: T | null // dropped onto an item (§14); `parent` is that item too
  }
  via: 'pointer' | 'keyboard' | 'action'
}

interface SortablePlace<T> {
  group: string | undefined
  parent: T | null // trees only, null = root
}
```

## Events

| Event | Payload | When |
|---|---|---|
| `update:items` | `T[]` | after `before-move` resolves true, or right away without it |
| `move` | `SortableMove` | together with `update:items` |

Cross-list: the source emits `update:items` without the items and the target emits it with them. An into-drop on a flat-list row: only the source emits. Both emit `move` with the same object.

Only the target runs `can-drop` and `before-move`. A cross-list move is usually one API call, and when both lists bind the same handler, running both would save it twice. While it is pending, both lists show the item as pending: faded in the source, held at its target in the destination. A source that must keep certain items locks them with per-item `sortable: false`.

## Item slot props

Added under one key so they can't collide with existing slot props:

```ts
sortable: {
  handleProps: Record<string, unknown> // aria-label, tabindex, pointer + key handlers, touch-action
  isDragging: boolean
  isPending: boolean
  move: (to: { parent?: T | null, before?: T | null, after?: T | null } | { into: T }) => void
  moveUp: () => void
  moveDown: () => void
}
```

`move*` go through `can-drop` and `before-move` like a drag does (`via: 'action'`).

## Slots

| Slot | Props | |
|---|---|---|
| `sortable-preview` | `{ item, count }` | the overlay clone. `count` = the item plus its descendants |
| `sortable-indicator` | `{ depth, accepted }` | replaces the insert line |

## VSortGroup (labs)

| Prop | Type | Default |
|---|---|---|
| `v-model` | `T[]` | |
| `tag` | `string` | `'div'` |
| `item-value` | `string \| (item) => unknown` | `'value'`, used as the Vue key; falls back to the item |
| `item-title` | `string \| (item) => unknown` | `'title'`, read by screen-reader announcements |
| `item-tag` | `string` | `'div'`, the wrapper each item renders in |
| `orientation` | `'vertical' \| 'horizontal' \| 'grid'` | `'vertical'` |
| `disabled` | `boolean` | |
| + shared props | | `sortable` defaults to `true` here; `'handle'` works as on the other components |

Default slot runs once per item: `{ item, index, sortable }`.

## VList

Shared props. With `sortable="handle"`, a grip renders in `#prepend` unless the slot overrides it. Supports VVirtualScroll inside VList.

## VTreeview

Shared props, plus:

| Prop | Type | Default | |
|---|---|---|---|
| `max-depth` | `number` | — | rejects drops where target depth + subtree height exceeds it |
| `sortable-expand-delay` | `number` | `600` | hover time before a collapsed parent opens |

`opened`, `selected` and `activated` keep their values across moves.

## VDataTable

`DataTableHeader.sortable` already means "click to sort by this column", so a table-level `sortable` would read as the same thing. Proposed:

| Prop | Type | |
|---|---|---|
| `reorder-rows` | `boolean \| 'handle'` | disabled while `sort-by` or `group-by` is active |
| `group`, `can-drop`, `before-move` | shared | |

Column order is not a table feature. The docs example derives `headers` from a sortable VList in a VMenu.

## VSplitter

| Prop | Type | Default | |
|---|---|---|---|
| `v-model` | `number \| string` | `50` | start pane size: number = percent, `'240px'` = px. Emits in the unit it was given |
| `min` / `max` | `number \| string` | `0` / `100` | same units as `v-model`, may be mixed (`min="200px" max="60"`) |
| `step` | `number` | `1` | arrow-key step. PageUp/PageDown use `max(10, step)` |
| `snap` | `(number \| string)[]` | — | detent points, percent or `'240px'`. m3e calls these `detents` |
| `orientation` | `'horizontal' \| 'vertical'` | `'horizontal'` | |
| `disabled` | `boolean` | | |

Slots: `start`, `end`, `handle`. The handle has `role="separator"`, `aria-valuenow`/`min`/`max`, `aria-controls` pointing at the start pane, and `aria-valuetext` from locale ("Left pane 30%, right pane 70%", RTL-aware). Keys: arrows, Home/End, PageUp/PageDown, Enter cycles snap points. A pane at 0 is `inert`. A px value keeps the start pane fixed when the container resizes, and a percent value scales with it.

## VNavigationDrawer

| Prop | Type | |
|---|---|---|
| `resizable` | `boolean` | handle on the inner edge. Off for temporary drawers |
| `v-model:width` | `number` | new `update:width` emit |
| `min-width` / `max-width` | `number \| string` | clamp while resizing. Defaults: `rail-width` / 50% of the layout |

Keyboard on the handle works as on VSplitter. `rail` and `expand-on-hover` disable the handle.

## VKanban (draft, Vuetify over v0 `Kanban`)

Built to compare against a `VSortGroup`-of-`VSortGroup` board. Whichever needs less code and reads better wins, and the other becomes a demo.

```vue
<v-kanban label="Sprint" @move="save">
  <v-kanban-column v-for="column in columns" :key="column.id" v-model="column.cards" :value="column.id" :title="column.title" :accept="limit(5)">
    <template #item="{ item }">
      <v-card :title="item.title" />
    </template>
  </v-kanban-column>
</v-kanban>
```

| Component | Props | Notes |
|---|---|---|
| `VKanban` | `label`, `disabled`, `orientation` | owns the live region and instructions (v0 `Kanban.LiveRegion` / `.Instructions`). `move` event `{ value, from, to, fromIndex, toIndex }` (v0 payload) |
| `VKanbanColumn` | `v-model` (cards), `value`, `title`, `accept(value, from, index)`, `disabled` | renders the v0 `Kanban.Column` + `Kanban.List`, styled as a VSheet with a header slot |
| `VKanbanItem` | `value`, `title`, `disabled` | optional. The column's `#item` slot wraps each card in it automatically |

Two mismatches with sortable, to settle once the comparison is done:

- v0 `accept(value, from, index)` vs our `can-drop(move)`
- no `before-move`/pending state in v0 Kanban

## Classes

- `v-sortable--dragging` on the container while a drag inside it is active
- `{component}-item--dragging` and `{component}-item--pending` on the row
- `v-sortable-indicator` and `v-sortable-preview`, rendered in the overlay container

Sass: indicator thickness and color, pending opacity, preview elevation. Everything gets `!default`.

## Keyboard (on the handle, or the row with `sortable: true`)

| Key | Idle | Grabbed |
|---|---|---|
| Space / Enter | grab | drop |
| Escape | — | cancel, restore scroll position and focus |
| ↑ ↓ (← → when horizontal) | normal list navigation | move one slot |
| Home / End | normal | first / last slot |
| ← → (tree) | normal | outdent / indent within the valid range |

## Locale (`$vuetify.sortable.*`)

`handle` (handle aria-label, `{0}` = item title), `grabbed`, `over`, `dropped`, `cancelled`, `rejected`, `pending`. Their placeholders follow Kanban's: item, position, size, parent.

## `v-drag`

Two modes on one element. Without `data` it is a **free move** and the element itself translates. With `data` it is a **drag source**: the element stays and a preview follows the pointer to a `v-drop` zone in the same `group`. Sortable lists don't accept `v-drag` sources (no copy mode for now).

### Modifiers

| Modifier | Same as |
|---|---|
| `.x` / `.y` | `axis: 'x' \| 'y'` |
| `.parent` / `.viewport` | `bounds: 'parent' \| 'viewport'` |
| `.handle` | `handle: '[data-drag-handle]'` |

Only boolean or enum options get modifiers. Numbers, selectors and callbacks go in the value.

### Value

`v-drag="onEnd"` (function shorthand), `v-drag="false"` (disabled), or:

```ts
interface DragDirectiveOptions<T = unknown> {
  disabled?: boolean
  handle?: string // selector inside el
  cancel?: string // selector that never starts a drag, default: inputs and [contenteditable]
  threshold?: number // px before the drag starts

  // free move
  position?: { x: number, y: number } // controlled: after onEnd the element shows this, so write it back
  axis?: 'x' | 'y'
  bounds?: 'parent' | 'viewport' | string | Element // string = closest(selector)
  grid?: number | [number, number] // snap step, also the keyboard step

  // drag source
  data?: T
  group?: string

  onStart?: (state: DragState<T>) => boolean | void // false vetoes
  onMove?: (state: DragState<T>) => void
  onEnd?: (state: DragState<T>) => void // dropped on nothing, or a free move ended
}

interface DragState<T> {
  el: HTMLElement
  data: T | undefined
  x: number // free move: translate offset, snapped and clamped
  y: number
  pointer: { x: number, y: number }
  via: 'pointer' | 'keyboard'
}
```

Free move writes the CSS `translate` property, not `transform`, so user transforms survive. `translate` needs Chrome 104, Firefox 72 and Safari 14.1, all below Vuetify's minimums ([MDN](https://developer.mozilla.org/en-US/docs/Web/CSS/translate)). `getSSRProps` renders the initial `position`.

Keyboard on the handle (or the element without a handle): Space/Enter grab and drop, arrows move by `grid` (default 8px, Shift ×4), Escape restores the start position.

### `v-drop`

```ts
interface DropDirectiveOptions<T = unknown> {
  group?: string
  canDrop?: (payload: DropPayload<T>) => boolean
  // true (or resolving true) = a sortable source removes the items
  onDrop: (payload: DropPayload<T>, pointer: { x: number, y: number }) => boolean | Promise<boolean> | void
}

type DropPayload<T> =
  | { source: 'drag', data: T } // from v-drag
  | { source: 'sortable', items: T[], from: SortablePlace<T> } // from a sortable list
```

The class `v-drop--over` is set while an accepted drag hovers.

### Examples

```vue
<v-toolbar v-drag.viewport.handle="{ position, onEnd: s => position = s }">
  <v-icon data-drag-handle icon="$drag" />
</v-toolbar>

<div v-drag.parent="{ position: block.at, grid: 16, onEnd: s => block.at = s }" />

<v-chip v-drag="{ data: 'heading', group: 'blocks' }">Heading</v-chip>
<section v-drop="{ group: 'blocks', onDrop: type => blocks.push(create(type)) }" />
```
