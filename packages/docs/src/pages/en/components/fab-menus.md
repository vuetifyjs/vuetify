---
emphasized: true
meta:
  nav: FAB menus
  title: FAB menu component
  description: The FAB menu component opens a floating action button into a short list of related actions.
  keywords: fab menu, floating action button menu, vuetify fab menu component, vue fab menu component, speed dial
related:
  - /components/floating-action-buttons/
  - /components/speed-dials/
  - /components/buttons/
features:
  github: /labs/VFabMenu/
  label: 'C: VFabMenu'
  report: true
---

# FAB menus

The `v-fab-menu` component opens a floating action button into a list of labeled actions stacked above it.

<PageFeatures />

::: warning

This feature was introduced in [v4.5.0](/getting-started/release-notes/?version=v4.5.0)

:::

## Installation

Labs components require manual import and registration with the Vuetify instance.

```js { resource="src/plugins/vuetify.js" }
import { VFabMenu, VFabMenuItem } from 'vuetify/labs/VFabMenu'

export default createVuetify({
  components: {
    VFabMenu,
    VFabMenuItem,
  },
})
```

## Usage

<ExamplesUsage name="v-fab-menu" />

<PromotedEntry />

## API

| Component | Description |
| - | - |
| [v-fab-menu](/api/v-fab-menu/) | Primary Component |
| [v-fab-menu-item](/api/v-fab-menu-item/) | Action inside the menu |

<ApiInline hide-links />

## Guide

Place `v-fab-menu` inside a [v-fab](/components/floating-action-buttons/). The FAB opens the menu, and its **location** decides where the items appear. With **location** set to `top`, they open downward.

A default slot hides the FAB's **icon**, so add an empty `v-icon` next to the menu to keep it.

Clicking an item closes the menu. So do Escape, a click outside and moving focus elsewhere. Arrow keys move focus between the FAB and the items.

Items take the menu's **color** unless they set their own. The list doesn't scroll, so keep it to a few actions and move the rest to a page or a dialog.

## Examples

### Misc

#### Close icon

Bind `v-model` to restyle the FAB while the menu is open. Here the plus turns into a close icon and the color changes.

<ExamplesExample file="v-fab-menu/misc-close-icon" />
