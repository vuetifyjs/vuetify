---
meta:
  nav: Floating toolbars
  title: Floating toolbar component
  description: The floating toolbar component displays actions above the content and can collapse into its main action.
  keywords: floating toolbar, vuetify floating toolbar component, vue floating toolbar component
related:
  - /components/toolbars/
  - /components/floating-action-buttons/
  - /components/buttons/
features:
  label: 'C: VFloatingToolbar'
  report: true
  github: /labs/VFloatingToolbar/
  spec: https://m3.material.io/components/toolbars/overview
---

# Floating toolbars

The `v-floating-toolbar` component displays a group of actions above the content. It can collapse into the content of its default slot, usually a FAB.

<PageFeatures />

## Installation

Labs components require manual import and registration with the Vuetify instance.

```js { resource="src/plugins/vuetify.js" }
import { VFloatingToolbar } from 'vuetify/labs/VFloatingToolbar'

export default createVuetify({
  components: {
    VFloatingToolbar,
  },
})
```

## Usage

<ExamplesUsage name="v-floating-toolbar" />

<PromotedEntry />

## API

| Component | Description |
| - | - |
| [v-floating-toolbar](/api/v-floating-toolbar/) | Primary Component |

<ApiInline hide-links />

## Guide

### Props

#### Location

Use **location** together with **position** to place the toolbar over the content. It keeps a margin from the edge it is anchored to. Use `direction="vertical"` for a toolbar on the start or end edge.

<ExamplesExample file="v-floating-toolbar/prop-location" />

## Examples

### Collapse on scroll

The **collapsed** prop hides the **prepend** and **append** slots, so only the main action stays visible while the user scrolls down. The toolbar expands again on scroll up or when it receives focus.

<ExamplesExample file="v-floating-toolbar/misc-collapse-on-scroll" />
