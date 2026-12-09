# Bundle cost: built-in DnD vs vuedraggable

Measured 2026-11-28. Baseline is `HEAD~1` of `feat/drag-sort` (dev + v0 1.4.0 bump; v0 gets bundled into `dist`, so the bump is kept out of the delta). Branch is `30bf963cfd`.

Method: `build:lib` + `build:dist` for both. Each scenario is a tiny Vite app build against `lib` with production `define` and Vue external. Sizes are minified, gzip -9. vuedraggable 4.1.0, sortablejs 1.14.0.

## Full bundle (`dist`)

| | dev | branch | Δ |
|---|---|---|---|
| vuetify.min.js | 219.5 KB | 234.9 KB | +15.5 KB |
| vuetify.min.css | 72.1 KB | 72.9 KB | +0.7 KB |

## Tree-shaken app, JS gz

CSS is +0.45 KB gz in every row.

| Scenario | dev | branch | Δ |
|---|---|---|---|
| VList, no `sortable` | 26.3 | 46.6 | +20.3 |
| VList `sortable` | — | 46.6 | +0 on top of that |
| VList + vuedraggable (dev) | 66.5 | — | +40.2 |
| VDataTable, no reorder | 95.0 | 114.0 | +19.0 |
| VDataTable `reorder-rows` | — | 114.0 | +0 |
| VDataTable + raw sortablejs (dev) | 109.3 | — | +14.3 |
| VTreeview, no `sortable` | 43.6 | 62.5 | +18.9 |
| VSelect (never sorts) | 77.1 | 95.4 | +18.3 |
| VList + VDataTable + VTreeview | 100.0 | 119.7 | +19.7 (shared, counted once) |
| `v-drag` + `v-drop` only | — | 16.0 | — |
| vuedraggable + sortablejs alone | 40.6 | — | — |

## Takeaways

- An app that needs sortable lists: 46.6 KB built-in vs 66.5 KB with vuedraggable. The built-in is about 20 KB cheaper, and it also covers trees, tables, keyboard and async `before-move`.
- vuedraggable is heavy because its `module` field points to a UMD build with core-js inlined (about 18 KB gz). sortablejs adds about 14.5 KB.
- An app that never uses DnD pays about 20 KB anyway. Sorting is switched on by a runtime prop, so the bundler can't drop the code. VSelect, VAutocomplete and anything else built on VList pay it too. Unminified sources of that cost:
  - `composables/sortable`: about 45 KB
  - v0 `useDragDrop` + adapters, `createRegistry`, observers, logger: about 45 KB
  - `sortable.sass`: imported unconditionally (the CSS delta)

## To fix before `dev`

Plain VList / VSelect must stop importing `composables/sortable` and v0 `useDragDrop`. Expected result: non-user delta near 0, user cost stays about 20 KB, still half of vuedraggable. Two ways:

### A. Load on first use (preferred)

VList, VTreeview, VDataTable and VSortGroup keep a small sync shell: items pass through and row props are empty. The first time `sortable` / `reorder-rows` becomes truthy, the shell runs `import()` for the implementation (`composables/sortable`, v0 `useDragDrop`, `sortable.sass`).

- No API change, nothing to install
- Tree-shaken apps get a lazy chunk; the main bundle only gains the shell (estimate under 1 KB, to measure)
- `vuetify.min.js` still contains everything, as the full build should
- Containers register when the chunk arrives. A row grabbed before that doesn't drag; on a page that enables sorting at load the window is a few ms
- Tests need to await the chunk
- SSR unaffected: the shell renders the same markup

### B. Explicit opt-in

`app.use(createSortable())` or a side-effect `import 'vuetify/sortable'` registers the implementation; components look it up when the prop is set.

- No async step; exactly 0 for apps that don't opt in
- One more setup step for users, plus a dev warning when `sortable` is set without it
- New package entry point and build config

`v-drag` / `v-drop` are opt-in already (unused directives are tree-shaken) and import the core directly in both cases.
