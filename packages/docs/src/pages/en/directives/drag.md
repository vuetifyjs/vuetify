---
emphasized: true
meta:
  nav: Drag
  title: Drag directive
  description: The drag directive moves an element with the pointer or the keyboard, or turns it into a source for drop zones.
  keywords: drag, draggable, vuetify drag directive, vue drag directive
related:
  - /directives/drop/
  - /directives/touch/
  - /components/dialogs/
features:
  label: 'D: drag'
  report: true
  github: /directives/drag/
---

# Drag directive

The `v-drag` directive moves an element with the pointer or the keyboard.

<PageFeatures />

::: warning

This feature requires [v4.4.0](/getting-started/release-notes/?version=v4.4.0)

:::

## Usage

The directive writes the CSS `translate` property and leaves `transform` untouched.

<ExamplesExample file="v-drag/usage" />

<PromotedEntry />

## API

| Directive                        | Description        |
|----------------------------------|--------------------|
| [v-drag](/api/v-drag-directive/) | The drag directive |

<ApiInline hide-links />

## Guide

### Position

Without `position` the directive keeps the offset itself. With `position` the element returns to that value after every drag, so write the new one back in `onMove` or `onEnd`.

### Resize handles

Use `translate: false` when the drag should change something else, such as a column width. The element stays in place, and `x` and `y` in the callbacks count from where each drag started.

### Drop zones

Set `data` to drag a copy of the element to a [v-drop](/directives/drop/) zone instead of moving the element itself.

## Examples

### Axis and bounds

Use the `x` or `y` modifier to lock movement to one axis, and `parent` or `viewport` to keep the element inside an area.

<ExamplesExample file="v-drag/option-axis" />

### Grid

Use `grid` to snap the position to a step.

<ExamplesExample file="v-drag/option-grid" />

### Movable, resizable dialog

Inputs never start a drag. Use `cancel` to exclude other elements. The corner grip uses `translate: false` and changes the dialog size instead of moving the grip.

<ExamplesExample file="v-drag/misc-dialog" />

## Accessibility

A `data-drag-handle` on a plain `div` can't take focus, so add `tabindex="0"` to it. Without a handle, add it to the element itself. Buttons and other focusable elements need nothing.

Arrow keys move a focused element without `data` by the `grid` step, or 8px without one. Hold Shift to move four steps at once.
