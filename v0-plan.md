# v0 — upstream issues

Gaps and bugs in `@vuetify/v0` found while building drag & drop (see `plan.md`). Checked against `../zero` master.

## useDragDrop: `onDrop` ignores `accept`

`onDrop()` in `packages/0/src/composables/useDragDrop/index.ts` only checks `drag.over` and the `onBeforeDrop` vetoes. It never reads `drag.willAccept`, so the zone under the pointer gets `onDrop` for a drag its `accept` refused.

- Repro: two drag types in one context, a zone with `accept: ['column']`, drop an `item` over it, and that zone's `onDrop` runs with the item.
- Hit in `dev/dnd/V0KanbanBoard.vue`: a card dropped on a locked (disabled) column falls through to the board's column zone, and `onDrop` spliced the card into the column list.
- Kanban doesn't show it because `KanbanList` checks the drop again in its own handler.
- Workaround: `onBeforeDrop: drag => drag.type === 'column'` on the zone.
- Fix: `bail(drag, 'reject')` when `!drag.willAccept`, before the vetoes.

## Kanban: expose intent, not motion

Motion stays in Vuetify. v0 should report enough that a design system can animate with CSS plus a small settle step. Today `dev/dnd/V0KanbanBoard.vue` works it all out itself. In priority order:

1. **Per-item shift.** `shift: -1 | 0 | 1` in Item slot props and as `data-shift`: which way the item moves to open the gap. That covers reorder within a column, collapsing the source column and opening the target column. Root sets the dragged item's size as a CSS variable (e.g. `--v0-drag-size`), so reflow becomes `[data-shift="1"] { transform: translateY(var(--v0-drag-size)) }`.
2. **One intent for pointer and keyboard.** Today the pointer exposes `root.pointer.slot`, an index that counts the dragged item and is missing for a stay or an empty column. The keyboard exposes `root.grabbed.target`, a final index. Replace both with `intent: { item, from: { column, index }, to: { column, index } | null, via, accepted }`, where `to.index` is always the final index. Column slot props get `gapIndex` for placeholders.
3. **Drop detection on drag-start positions, guaranteed.** `useDragDrop` already caches rects at drag start, which is why transform-based reflow doesn't jitter. Document that and expose the snapshot, so consumers don't measure a second time.
4. **Lifecycle callbacks.** `onStart`, `onIntent`, `onDrop`, `onCancel`, each with `from` / `to` and the elements involved, called before the DOM changes. The board's drop animation currently depends on a pre-flush watcher catching the translated position before Vue re-renders.
5. **Pointer offset in Item slot props** (`delta` while dragging), instead of reaching into `useKanbanRoot().dnd.active`.

6. **Hysteresis or a resolver hook.** `resolveDropPosition` (`useDragDrop/index.ts`) picks the slot before the first card midpoint the pointer hasn't crossed, measured against drag-start rects, with no hysteresis. Moving a few pixels across a card's midpoint flips the target. Once cards slide (item 1), the flip is obvious: with the pointer on the lower half of a card's original position, the gap opens below that card while the dragged card still covers it. Fix one of two ways:
   - Keep the target while the pointer is inside the open gap, and only move it after crossing the *shifted* neighbour's midpoint, as react-beautiful-dnd does. Vuetify's `useSortable` does the same in placeholder mode with `overPlaceholder()`.
   - Let consumers supply their own resolver. Today Kanban drops at v0's index with no hook, so a demo can't correct it without breaking the screen-reader announcement.

Not motion, but v0's job too:

- **Text selection.** `PointerAdapter` listens on `document` without `preventDefault`, so a pointer drag extends the text selection. Consumers have to set `user-select: none` on `body` themselves.
- **Inline `accept` loops forever.** `<Kanban.Column :accept="(card, from) => …">` makes a new function on every render. Zone `willAccept` reads `accept` reactively, and `KanbanList` watches `() => [isOver, willAccept, indicator, …]`. That getter returns a new array each time, so the watcher fires even when the values are unchanged and `publish()` calls `root.aim({ … })` with a new object. Anything rendering from `root.pointer` re-renders, makes another `accept`, and Vue stops it with "Maximum recursive updates exceeded". It only happens while the pointer is over that column. Fix: compare the watched values instead of the array, or skip `aim()` when the column and slot are unchanged.
- **Column dragging.** `createKanban` has `columns.move()`, but the components have no column drag. The board adds columns to Kanban's drag context as a second drag type, which is how it ran into the `onDrop` / `accept` bug above.

Items 1 and 2 are the big ones. With them, the board's motion becomes CSS that Vuetify could ship as-is.
