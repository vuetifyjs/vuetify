# Drag & drop sorting — vision (#12716)

## Goal

Reordering and moving items between Vuetify lists, trees and tables without installing SortableJS / vuedraggable. Users who outgrow our API drop down to `@vuetify/v0` `useDragDrop`. They should never have to go back to SortableJS.

## Core decisions

### 1. Data-driven, not DOM-driven

SortableJS moves DOM nodes and Vue then fights it, which is why vuedraggable needs `item-key`, wrapper divs and `@change` to sync data back (both in revolve `r-sortable-list` and the 983r9w data-table playground). Our components never move DOM. A drop yields a **move intent** and the component writes `v-model`. Vue renders the new order.

### 2. Intent is relative to neighbours, not raw indices

```ts
to: { parent: P | null, before: X | null, after: Y | null } // or { into: Z }, see §14
```

Full type in api-outline.md.

Indices break under filtering, pagination and virtualization. "Insert after X under parent P" survives all three. Indices are resolved against the full array only when the move is applied.

### 3. Every tree is a flat list of rows plus depth

VList, VDataTable and VTreeview all render visible rows in order. A tree is those rows plus a `depth` each. A drop target is `(slot, depth)`:

- vertical pointer position → slot between two visible rows
- horizontal offset → depth, clamped to what is valid at that slot (min: next row's depth, max: previous row's depth + 1)
- `(slot, depth)` → `(parent, before, after)`

One model then covers flat lists, nested trees, virtualized lists (rows come from offset math, not DOM children) and dragging between two trees. v0's current nested approach (a zone per children container, "home" = nearest zone) can't do virtualization, so we don't build on it.

**Depth limit** is enforced, not warned: `max-depth` rejects any `(slot, depth)` where `depth + height(subtree) > maxDepth`. Rejected targets show no indicator, and keyboard moves skip them. Revolve only painted the ghost red.

### 4. Confirmation and async saves: pending state

A dialog confirm, an API call or a websocket ack all have the same shape: the move is proposed, then settles later. A plain controlled v-model can't express "in flight". It only snaps back, and `useProxiedModel` returns the prop value until the parent writes. So:

```vue
<v-list
  v-model:items="items"
  sortable
  :before-move="move => api.save(move)"
/>
```

- `before-move` returns `boolean | Promise<boolean>`. While it is pending, the item renders at its target with a pending class and can't be dragged again. Other items stay draggable.
- `true` → emit `update:modelValue`. `false` or reject → animate back, announce the cancel.
- If the model changes from outside while a move is pending (a websocket push), the pending move is re-applied to the new array through its neighbour-relative intent (§2). If its item or neighbours are gone, it is dropped.
- Without `before-move`, the controlled v-model setter still works for apps that don't need a pending state.

### 5. Indicator line by default, no live reflow

Three feedback styles exist: live reflow (slicksort), placeholder ghost (vue-tree-dnd), thin insert line (formkit insert, v0 `DropIndicator`). We default to the **line**, indented to the target depth. It costs nothing with virtualization, is honest about depth in trees, and doesn't jump when big items are dragged. The drag preview is a single-row clone in an overlay. A subtree shows its root row plus a "+N" badge, never the whole subtree. Live reflow can come later as opt-in for short flat lists.

### 6. One shared drag context, `group` + `can-drop` pick drop areas

A pointer drags one thing at a time, so one v0 `useDragDrop` context per Vuetify app (created lazily) is enough. Cross-list and cross-tree moves need no common ancestor.

- `group="tasks"`: lists with the same group exchange items. Without a group, a list only reorders itself.
- `can-drop(move) => boolean` covers everything else: one-way flow (`move.from.group === 'backlog'`), capacity limits, type checks. It runs on every hover, so it must be sync. The async decision belongs in `before-move`.

SortableJS's `{ name, pull, put }` object is expressible with these two, except `pull: 'clone'` (copy mode), which is out of scope for now.

### 7. Pointer events, not HTML5 DnD

v0 already uses pointer events. HTML5 DnD gives a poor preview, is weak on touch and can't be restyled. What we lose is dragging between windows and from the OS, both out of scope.

Pointer events don't auto-scroll, so we implement **edge auto-scroll** for the nearest scrollable ancestor and the window (svelte-dnd-list behaviour). It is required, not polish: virtual lists are useless without it.

### 8. Activation

- handle (`#prepend` grip, or any element with slot-provided `handleProps`): immediate, `touch-action: none` on the handle only
- whole row, mouse: distance threshold
- whole row, touch: long press (reuse `v-touch-hold`), so vertical scroll still works

This leaves horizontal swipe free for a future SwipeRow-style "swipe to reveal actions" on VListItem.

### 9. Keyboard and a11y are index-based

v0's `KeyboardAdapter` moves a virtual pointer 16 px per arrow press, which is pixel-based and wrong for rows of any other height. v0 `Kanban` already replaced it with grab → shift(up/down/first/last/prev/next) → drop/cancel plus live-region announcements. We use that model:

- Space/Enter grab and drop, Escape cancels, arrows move by slot, Home/End jump
- in trees, Left/Right change depth within the valid range
- announcements go through `useLocale`

WCAG 2.2 SC 2.5.7 (Dragging Movements, AA) requires a single-pointer alternative to dragging. Slot props expose `move(to)` / `moveUp()` / `moveDown()` so apps can add buttons or a "Move to…" menu with one line.

### 10. Naming

`draggable` already means two other things: the native HTML attribute on VChip/VImg, and drag-to-scroll on VSlideGroup/VInfiniteCarousel. The new prop is **`sortable`** (boolean | `'handle'`), with `group`, `can-drop`, `before-move` and `max-depth` beside it. `can-drop` is the same name on sortable components and `v-drop` (`canDrop` in the directive value), matching Pragmatic drag and drop.

### 11. `v-drag` for free movement and drag sources, not for sorting

Sorting stays a component feature, because a sortable item needs its container (index, v-model, keyboard model). `v-drag` covers the jobs that have no container:

- **free move**: floating panels and toolbars, absolutely positioned blocks in a page-builder canvas. Supports axis, bounds, grid snap and a controlled `position`.
- **drag source**: an element carrying `data` to a `v-drop` zone with the same `group`. The element stays put and the zone's `onDrop` decides what happens. Sortable lists don't accept `v-drag` sources yet, since that is copy mode.

`v-drop` zones also accept items dragged out of sortable lists (§14).

Directives are what people reach for (`v-tooltip` vs `VTooltip`), and these two jobs fit one per element. The draft is in api-outline.md.

### 12. Dashboard arrangement is its own component

Widgets on a dot grid, placed by `{ x, y, w, h }`, pushing others aside instead of overlapping, some resizable. That is 2D placement with a layout model of all items, not ordering, so neither `sortable` nor `v-drag` can do it. A labs component (working name `VGridLayout`) owns the item array, the collision and compaction rules and the resize handles. It reuses the pointer, snap and auto-scroll code from `v-drag`.

Shopify Draggable's swappable grid is skipped. The real need behind it is either grid ordering (`VSortGroup orientation="grid"`, CSS grid reflows by index) or dashboard placement.

### 13. Dragging a selected item drags the whole selection

"Selection" means activated items (ctrl/⌘+click via `active-strategy`) or checked items (`selected`). Grabbing a row that is among two or more activated rows drags all of them, in visible order; otherwise the same applies to checked rows. Grabbing an unselected row drags only that row and leaves the selection alone. The preview shows the grabbed row with a badge showing how many items move. The move therefore always carries `items: T[]`, even for one item, so multi-drag never needs a breaking change. In trees, a selected descendant of another selected item travels inside its ancestor instead of moving on its own.

### 14. Dropping onto an item, not only between items

Half of VTreeview's use cases are file trees. There, dropping on a folder means "move into it", and where the item lands among the folder's children often doesn't matter, because the app sorts by name.

- The pointer over the middle of a row means **into**, and over its top or bottom edge means **between**. The target is then `to.into = item` instead of `before`/`after`, and the row highlights instead of drawing a line.
- `drop-position: 'between' | 'into' | 'any'`. Use `'into'` for app-sorted file trees, where between-slots are meaningless and no line is drawn.
- Into a tree item: the item becomes its last child. Only items with a children array accept into-drops by default, so empty folders work and files don't. `can-drop` overrides this.
- Defaults: VTreeview `'any'`, everything else `'between'`.
- Into a flat-list row (a folder row among file rows in a VDataTable): the target list doesn't change, the source removes the items and `move` tells the app where they went.
- Onto anything else (a card, a trash zone, a person to assign to): `v-drop` on that element accepts sortable items. Its `onDrop` returns `true` (or resolves `true`) to have the source remove the items, and anything else to keep them. Trash returns `true`, assign returns nothing.

### 15. Resizing: VSplitter and VNavigationDrawer

Resizing is a drag with one axis and a clamped value, so it uses the same pointer code as `v-drag`.

- **VSplitter**: two panes with a separator handle. The API follows m3e `split-pane`: a `v-model` in percent (number) or px (`'240px'`), `min`/`max`, keyboard on a `role="separator"` handle, and orientation. Nested splitters handle multi-pane layouts.
- **VNavigationDrawer `resizable`**: a handle on the inner edge, `v-model:width`, and clamping. Layout already re-flows on width changes. On mobile (temporary drawer) the handle is off, so it doesn't fight the swipe gesture.
- **VDialog**: no prop, only a demo of `v-drag.viewport.handle` on the title bar.

### 16. Cancelling a drag in a scrollable or virtual list

Auto-scroll carries the user far from where the drag started, so "drop it back where it was" stops being a realistic way to cancel. Ways out, in the order people try them:

- **Escape** cancels pointer and keyboard drags alike.
- **Release outside the list.** Auto-scroll only runs while the pointer is in an edge band *inside* the scroll container. Once it leaves the container, scrolling stops, the indicator disappears and the preview shows a "no drop" state, so a release there cancels. When the window is the scroller, the band sits at the viewport edges but only counts while the pointer is horizontally over the list. Moving sideways off the list is always a way out.
- **Release over the origin slot** is a no-op, as v0 already does.
- **Cancel scrolls back.** The scroll position from drag start is restored smoothly, and the origin row is scrolled into view for virtual lists. The user sees the item return home instead of losing their place. Keyboard cancel also puts focus back on the item.
- **Touch on a full-width list** has neither Escape nor an "outside". Sideways off the list still works on most layouts. For the rest, the safety nets are `before-move` (confirm) and an undo snackbar demo, not a gesture we'd have to teach.

Auto-scroll starts only after the pointer dwells in the band for a moment (~300 ms), so passing through the band on the way out doesn't scroll. Speed ramps with depth into the band. Wheel and trackpad scrolling keep working during a drag.

## Where the code lives

Everything is built in Vuetify for now. Logic that isn't styling goes in standalone files under `src/composables/sortable/` with no component imports:

- `resolve.ts`: point → slot, including grid
- `tree.ts`: flatten, `(slot, depth)` ↔ `(parent, before, after)`, depth limit
- `keyboard.ts`: grab/shift/drop plus announcements
- `autoscroll.ts`
- `move.ts`: apply an intent to an array or tree

Each one takes plain data and an injected v0 `useDragDrop` context, so moving them into v0 later is a cut-and-paste. Rows, indicator, preview, props, locale strings and VTreeview state stay in Vuetify.

v0 bugs or gaps we hit, such as the hardcoded `zoneEl.children` slot resolution and the 16 px keyboard steps, are reported upstream but not blocked on.

## Non-goals

- neodrag-style plugin pipeline in `v-drag`. Hooks (`onStart` can veto, `onMove`, `onEnd`) cover custom logic.
- swappable grid (§12)
- drag-reordering inside VDataTable headers. Column management is a docs example: a VMenu holding a sortable VList with checkboxes, which derives `headers`. It has no header a11y to solve and adds no weight to VDataTable.
- snapping/attraction (varlet)
- extracting the four existing `draggable` props
- dragging files in from the OS, or between windows

## Comparison demos

Every feature ships with a twin built *without* Vuetify's API (SortableJS/vuedraggable, or raw v0) as play.vuetifyjs.com links next to the docs example, not as docs dependencies. If our version takes more code or can't express the twin, the API is wrong.

## Open questions

None right now.
