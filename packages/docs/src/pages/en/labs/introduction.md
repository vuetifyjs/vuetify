---
meta:
  nav: Introduction
  title: Introduction to Labs
  description: A collection of in-development components for testing purposes before final release
  keywords: labs
related:
  - /getting-started/installation/
  - /getting-started/browser-support/
  - /introduction/sponsors-and-backers/
---

# Vuetify Labs

Experiment and use in-development components before they're released.

<PageFeatures />

## What is Labs? { id=what-is-labs }

Labs is a new way for developers to use unfinished components in an alpha state.

::: error
Components available through Labs are considered **NOT** production ready and only to be used for testing purposes. Breaking changes will be introduced in patch releases and no support will be provided.
:::

## Usage

Using a Labs component is as simple as importing from `vuetify/labs`. The following example shows how to import and bootstrap `v-mask-input` in your component:

```html
<template>
  <v-mask-input />
</template>

<script setup>
  import { VMaskInput } from 'vuetify/labs/VMaskInput'
</script>
```

Alternatively you can make the component available globally by importing it in your Vuetify plugin file:

```js { resource="src/plugins/vuetify.js" }
import { createVuetify } from 'vuetify'
import { VMaskInput } from 'vuetify/labs/VMaskInput'

export default createVuetify({
  components: {
    VMaskInput,
  },
})
```

When Vuetify instantiates it will register `VMaskInput` as a usable component within templates.

If you wish to install all available Vuetify components use the following code snippet:

```js { resource="src/plugins/vuetify.js" }
import { createVuetify } from 'vuetify'
import * as components from 'vuetify/components'
import * as labsComponents from 'vuetify/labs/components'

export default createVuetify({
  components: {
    ...components,
    ...labsComponents,
  },
})
```

<PromotedEntry />

## Available Components

The following is a list of available and up-and-coming components for use with Labs:

| Component                                            | Description                                                | Min Version                                                |
|------------------------------------------------------|------------------------------------------------------------|------------------------------------------------------------|
| [v-mask-input](/components/mask-inputs/)             | A text field that formats input against a mask             | [v3.9.0](/getting-started/release-notes/?version=v3.9.0)   |
| [v-date-time-input](/components/date-time-inputs/)   | A text field with a date picker and a time picker          | [v4.4.0](/getting-started/release-notes/?version=v4.4.0)   |

::: warning
Lab component APIs are **NOT** finalized and can and will change. You should **EXPECT** for things to break during the course of development.
:::
