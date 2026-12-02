---
emphasized: true
meta:
  nav: Drop
  title: Drop directive
  description: The drop directive turns an element into a target for items dragged with v-drag.
  keywords: drop, drop zone, drag and drop, vuetify drop directive, vue drag and drop
related:
  - /directives/drag/
  - /components/cards/
  - /components/lists/
features:
  label: 'D: drop'
  report: true
  github: /directives/drop/
---

# Drop directive

The `v-drop` directive turns an element into a target for items dragged with [v-drag](/directives/drag/).

<PageFeatures />

::: warning

This feature requires [v4.4.0](/getting-started/release-notes/?version=v4.4.0)

:::

## Usage

Sources and zones connect through the same `group`. Use `canDrop` to refuse some items.

<ExamplesExample file="v-drop/usage" />

::: info

Keyboard users can grab a focused source with Space or Enter and move it with the arrow keys, which is slow over long distances. Where the action matters, also offer it from a menu or a button.

:::

<PromotedEntry />

## API

| Directive                        | Description        |
|----------------------------------|--------------------|
| [v-drop](/api/v-drop-directive/) | The drop directive |

<ApiInline hide-links />

## Guide

### Feedback

A zone gets the `data-v-drop-over` attribute while an item it accepts is over it. The source element gets `data-v-drag-source` while its copy follows the pointer, and `onEnd` on the source receives `dropped: true` when a zone took the item.

## Examples

### Drop position

The second argument of `onDrop` holds `x` and `y`, the position of the dragged copy inside the zone. Use it to place the new item where it was dropped.

<ExamplesExample file="v-drop/misc-drop-position" />
