---
emphasized: true
meta:
  title: Component augmentation
  description: Wrap Vuetify components to add your own props, behavior and slot content while keeping their types.
  keywords: wrapper component, extend component, component types, defineSlots, typescript
related:
  - /features/aliasing/
  - /features/global-configuration/
  - /features/blueprints/
features:
  report: true
---

# Component augmentation

Wrap Vuetify components to add your own props, behavior or slot content.

<PageFeatures />

::: warning

This feature requires [v4.4.0](/getting-started/release-notes/?version=v4.4.0)

:::

## Aliases

If a component only needs different default props, use an [alias](/features/aliasing/) instead of a wrapper.

## Wrappers

Use a wrapper for behavior or slot content. When the app uses wrappers instead of Vuetify components directly, a Vuetify upgrade or a design change touches one file instead of every usage.

```html { resource="src/components/AppTextField.vue" }
<template>
  <v-text-field
    :counter="maxLength"
    :rules="[v => !v || v.length <= maxLength || 'Too long']"
  >
    <template v-for="(_, name) in $slots" #[name]="slotProps">
      <slot :name="name as keyof VTextFieldSlots" v-bind="slotProps ?? {}" />
    </template>
  </v-text-field>
</template>

<script setup lang="ts">
  import type { ComponentSlots, VTextFieldProps, VTextFieldSlots } from 'vuetify/types'

  interface Props extends /* @vue-ignore */ VTextFieldProps {
    maxLength?: number
  }

  const { maxLength = 120 } = defineProps<Props>()
  defineSlots<ComponentSlots<VTextFieldSlots>>()
</script>
```

`/* @vue-ignore */` keeps Vuetify props out of the wrapper's runtime props. They still type-check, fall through to `v-text-field` as attributes, and leave its [global defaults](/features/global-configuration/) in effect. Declared as runtime props, every unset boolean would become `false` and override those defaults once forwarded.

`vuetify/types` has `VXProps`, `VXSlots` and `VXEmits` for each component that has props, slots or events. Labs components are not included.
