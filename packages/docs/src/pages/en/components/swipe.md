---
emphasized: true
meta:
  nav: Swipe
  title: Swipe component
  description: The swipe component lets users drag content sideways to trigger or reveal actions placed behind it.
  keywords: vuetify swipe component, vue swipe component, swipe to dismiss, swipe actions, swipeable list item
related:
  - /components/lists/
  - /components/cards/
  - /directives/drag/
features:
  github: /components/VSwipe/
  label: 'C: VSwipe'
  report: true
---

# Swipe

The `v-swipe` component wraps content that users drag sideways to trigger or reveal actions placed behind it.

<PageFeatures />

::: warning

This feature was introduced in [v4.4.0](/getting-started/release-notes/?version=v4.4.0).

:::

## Usage

Drag a list item past the threshold and let go to dismiss it.

<ExamplesExample file="v-swipe/usage" />

<PromotedEntry />

## API

| Component | Description |
| - | - |
| [v-swipe](/api/v-swipe/) | Primary Component |

<ApiInline hide-links />

## Guide

Use **start-icon** and **end-icon** to place an action behind each side, and **start-color** and **end-color** to color it. The content can only be dragged toward a side that has an action. The action fills with its color once the drag passes **threshold** and has stayed there for **trigger-delay** milliseconds.

For custom actions, use the **start** and **end** slots. They receive `armed`, which turns true at the same moment.

Without **dismiss** or **reveal**, the content springs back when the drag ends and emits `swipe` with the side.

Swiping is a shortcut. Keep the same actions reachable another way, such as a menu or a details page. Call `swipe(side)` from the default slot props or the exposed method to run the action with the same animation.

## Examples

### Props

#### Reveal

Use **reveal** to keep the content open at a given width when the drag ends. `v-model` holds the open side. Tapping the open content closes it instead of passing the click through.

<ExamplesExample file="v-swipe/prop-reveal" />

### Misc

#### Toggle

Change **start-icon** with the state to make the swipe a toggle. Set **rounded** to match the corners of the wrapped content, such as a card.

<ExamplesExample file="v-swipe/misc-toggle" />

#### Undo

Remove the item as soon as the swipe ends and send the request in the background. A [v-snackbar-queue](/components/snackbar-queue/) offers **Undo** on success and puts the item back on failure. The menu runs the same swipe through `swipe` from the default slot props.

<ExamplesExample file="v-swipe/misc-undo" />
