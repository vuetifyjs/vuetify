# Drag & drop sorting — plan

Every PR targets `dev` (new feature). The component work starts in labs.

## Next session: start here

**Working tree state:**

- `feat/drag-sort` sits on `dev`: `ts,rspack,etc.` (the handwritten `.d.ts` experiment) then `wip` (all drag & drop work). Later changes are uncommitted on top
- Sortable props, emits and slot types are ported to the `*.types.d.ts` files, with shared types in `composables/sortable/sortable.types.d.ts`. The drift check passes. Labs `VSortGroup` and `VSplitter` have no `.types.d.ts` yet, so it doesn't cover them
- `pnpm lint` passes
- Built-in motion (`src/composables/sortable/motion.ts`) landed this session: FLIP slides, a drop/cancel glide from the preview, the last target held outside zones, targeting from the dragged item's center, and placeholder as `VSortGroup`'s default. Upstream v0 gaps are in `v0-plan.md`

## Status (2026-11-27)

Demos: `pnpm dev`, then `localhost:8090/dnd/sort-group` (the drawer links every page).

| Phase | State | Not done yet |
|---|---|---|
| 0 spike | done | nested registry fix landed with a test (`useNestedItem` registered stale ids when a move hit before its first tick) |
| 1 logic files | done: `tree`, `move`, `resolve`, `autoscroll`, `overlay`, `context` | keyboard logic lives in `index.ts`, not its own file |
| 2 VSortGroup | done | `move(to)` slot action (only `moveUp`/`moveDown` exist), per-item lock (`sortable: false` in item props), external-push-while-pending demo |
| 3 VList | done, plus VVirtualScroll `sortable` | default grip icon for `sortable="handle"` (needs a `$drag` alias in all 15 iconsets) |
| 4 VTreeview | done | file-manager demo pairing a tree with a table |
| 5 VDataTable | `reorder-rows` done | VDataTableVirtual, into-drops onto folder rows, selection drag |
| 6 column management | not started | |
| 7 v-drag / v-drop | done | grab-mode keyboard on drag sources |
| 8 resizing | done | |
| 9 Kanban | both boards built (`/dnd/kanban`, `/dnd/twin/kanban-v0`) | `VKanban` component; keyboard moves between groups (v0 has them, we don't) |

Across phases: locale strings exist in all 45 locales, but I translated them, so native speakers should review. No api-generator descriptions, `new-in.json` entries or docs pages yet. Touch long-press and RTL are untested on real devices.

## Demos

Every demo is a page under `packages/vuetify/dev/` registered in `dev/router.js` (e.g. `dev/dnd/tree-files.vue` → `/dnd/tree-files`). Each pairs with its comparison twin, which is a page as well. Playground.vue stays a scratchpad. The best demos move to docs examples later.

## 0. Spike (no PR)

Answer these before writing any API:

- Prototype `(slot, depth)` resolution on VVirtualScroll with rows from `calculateOffset` math. Check that the dragged source row survives being scrolled out of the render window (keep it mounted, hidden, or detach the preview first).
- Write a red test for VTreeview reparenting. Hypothesis: when Vue mounts the item under its new parent before it unmounts the old one, `nested` registers the id twice (duplicate warning) and the later unregister removes the live entry, losing `opened`/`selected`. Fix the registry so register/unregister can come in either order.
- Build the comparison twins first (vuedraggable flat, nested with depth limit, VDataTable rows, two trees, a file tree with multi-select). They become the acceptance tests for each phase.

## 1. Logic files (in Vuetify, shaped for v0)

`src/composables/sortable/{resolve,tree,keyboard,autoscroll,move}.ts` on top of the v0 `useDragDrop` we already ship. Each file takes plain data and has no component imports. Unit tests for `tree.ts` and `move.ts` only: they decide where user data lands.

Report v0 gaps upstream as we hit them (children-rect slot resolution, pixel keyboard steps, no auto-scroll) without waiting on fixes.

## 2. Labs `VSortGroup`

General-purpose component for layouts that aren't a VList, such as cards in a grid or chips:

```vue
<v-sort-group v-model="items" group="a" tag="div" v-slot="{ item, handleProps, move }">
  <v-card>…<v-icon v-bind="handleProps" icon="$drag" /></v-card>
</v-sort-group>
```

It owns the loop, which lets it map rows to indices and later virtualize. Scope:

- shared app drag context, `group`, `can-drop`
- multi-item moves (`items: T[]`) wired through, even before any component has selection
- `before-move` pending state: item held at target, re-applied when the model changes from outside, rolled back on false/reject
- indicator line, overlay preview, edge auto-scroll (band inside the container, dwell, ramp)
- cancel: Escape, release outside, scroll-back on cancel (vision §16). Browser test: cancel after auto-scrolling restores the order and the scroll position
- handle, mouse threshold and touch long-press activation
- keyboard, live region, `move` slot actions (SC 2.5.7), RTL (horizontal axis, depth direction)
- demos: confirm via VDialog, fake API call with random failure, external model push while a move is pending
- forced-colors visible indicator, reduced-motion preview

## 3. VList `sortable`

Reuses VSortGroup internals. Adds a grip in `#prepend` for `sortable="handle"`, and VVirtualScroll inside VList. Demos: basic, handle, two lists, confirm dialog, virtual 10k.

## 4. VTreeview `sortable`

- flattened rows + depth, Left/Right depth on keyboard, horizontal pointer offset for depth
- `max-depth` enforced as in vision §3
- auto-expand a collapsed parent after hovering it for a delay
- reparenting fix from the spike
- cross-tree moves via `group`. Each tree gets one model write (source removes, target inserts) and the move intent tells the app which items moved where.
- file trees: into-drops, `drop-position="into"` for app-sorted folders, folders-only by default
- dragging the selection, with nested selected items carried inside their selected ancestor
- demo: file manager with a VTreeview of folders and a VDataTable of files. Drag files (multi-select) onto a folder row in either one, and to a trash `v-drop`.

## 5. VDataTable rows

- rows in `tbody`, `VDataTableVirtual` through the same offset resolver
- neighbour-relative intent makes filtered and paginated views correct
- dragging disabled while `sort-by` or `group-by` is active
- dragging the selection, and into-drops onto folder rows
- revolve's `orderNumber` pattern becomes a docs recipe written in `@update:model-value`, not a prop

## 6. VDataTable column management (docs only)

Example: a VMenu with a sortable VList of columns plus visibility checkboxes. `headers` is a computed from that list. No VDataTable changes.

## 7. `v-drag` / `v-drop`

Free move first: floating toolbar, page-builder canvas with grid snap. Then drag sources with `data` and `v-drop` zones, with a page-builder demo (blocks dropped onto canvas regions). The pointer, snap and auto-scroll code is shared with sortable.

## 8. Resizing

- labs `VSplitter` (API in api-outline.md), nested-split demo
- VNavigationDrawer `resizable` + `v-model:width`
- VDialog drag by title bar, as a demo only

## 9. Kanban comparison (last)

Build the same board twice: `VSortGroup` columns inside a sortable `VSortGroup`, and `VKanban` over v0 `Kanban`. Compare code size, keyboard and screen-reader flow, and pending state. Settle the predicate mismatch (v0 `accept` vs our `can-drop`). One of the two ships; the other stays as a dev page.

## 10. `VSortGroup` / `VSortItem`, shaped like `VItemGroup` / `VItem`

`VItemGroup` holds the selection logic, and each `VItem` registers itself and only hands slot props to the developer's markup. The same split for sorting:

- `<v-sort-group v-model="items">` holds the order, `group`, `can-drop`, `before-move` and motion. It renders a wrapper element, or nothing in a renderless mode
- `<v-sort-item :value="item" v-slot="{ props, handleProps, isDragging, isPending }">` sits in the developer's own `v-for`. `v-bind="props"` puts `data-sortable-index` and the state classes on any element, like `VItem`'s `toggle`
- What it unlocks: any markup and nested layouts, with no item slot inside the component

Open questions to prove first:

- Placeholder: the group can't insert into the developer's `v-for`. Either each item renders the placeholder before itself when the gap is there, with the group rendering a trailing one, or a renderless item exposes a `placeholder` flag or a `<v-sort-placeholder>` piece
- Order comes from the `v-model` array, not registration order. That order breaks under keyed `v-for` moves, which `VItemGroup` can live with but sorting can't
- It mostly replaces the current item slot, so decide while `VSortGroup` is in labs
- Prototype after the built-in motion has settled. It sits on the same composable, so the work is API shape

## Research: dnd-kit (`clauderic/dnd-kit`)

A closer look before the API freezes. Check each against the current source rather than memory, since the newer framework-agnostic packages may have moved things:

- Sensors and activation constraints: distance, delay and tolerance for pointer and touch, compared with our threshold and long-press
- Collision detection as swappable strategies (closest center, closest corners, rect intersection, pointer within) vs our single `hit()` with the dragged item's center and placeholder hysteresis
- Sortable strategies (vertical list, horizontal, rect/grid): transforms computed from rects measured once, vs our FLIP over real reflow
- Measuring strategies (when rects are measured: before, during or always) and how they avoid feedback loops
- `DragOverlay` vs our cloned preview: theming, portals and the drop animation
- Modifiers (restrict to axis, parent or window, snap to grid) as a small composable hook we may want
- Accessibility: announcements, screen reader instructions and keyboard coordinate getters, compared with our `$vuetify.sortable.*` strings and grab-mode keys
- Auto-scroll thresholds and acceleration vs `autoscroll.ts`
- Anything in the newer architecture (plugins, optimistic sorting, feedback) that maps to v0 primitives, to feed `v0-plan.md`

Outcome: a short "adopt / skip / already better" list per item.

## Split out: `VGridLayout`

`{ x, y, w, h }` items, vertical compaction, push-aside on overlap, opt-in resize handles, keyboard move and resize by cell, a dot-grid background through a Sass variable. Responsive layouts per breakpoint come after the first version.

## Later / maybe

- a drop released while auto-scrolling lands in the slot just past the edge, out of view. Scroll the dropped row into view after such a drop
- selected rows join the preview stack on pick-up while the rest close the gaps (built on the motion layer, `VSortGroup` first, VDataTable only after it's proven there)
- SwipeRow-style swipe actions on VListItem (horizontal axis, coexists with long-press drag)

## Done means

For each phase: the Vuetify version takes no more code than its comparison twin, keyboard and screen reader flows work end to end, and there are browser tests for drop index/parent resolution and depth rejection. Those two decide where user data lands, so they get tests. Visuals get none.
