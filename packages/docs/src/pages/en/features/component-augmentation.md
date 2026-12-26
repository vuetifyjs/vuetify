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

  const { maxLength = 120 } = defineProps<Props>() // warning: VTextFieldProps land in attrs instead
  defineSlots<ComponentSlots<VTextFieldSlots>>()
</script>
```

`/* @vue-ignore */` keeps Vuetify props out of the wrapper's runtime props. They still type-check, fall through to `v-text-field` as attributes, and leave its [global defaults](/features/global-configuration/) in effect. Declared as runtime props, every unset boolean would become `false` and override those defaults once forwarded.

`vuetify/types` has `VXProps`, `VXSlots` and `VXEmits` for each component that has props, slots or events. Labs components are not included.

### Reading Vuetify props

With `@vue-ignore`, Vuetify props are always `undefined` inside the wrapper, and TypeScript won't warn you. To use one, declare it again and pass it to the Vuetify component yourself.

```html { resource="src/components/AppFigure.vue" }
<template>
  <figure>
    <v-img v-bind="$attrs" :src="src" />
    <figcaption>
      {{ caption }} (<a :href="src">full size</a>)
    </figcaption>
  </figure>
</template>

<script setup lang="ts">
  import type { VImgProps } from 'vuetify/types'

  interface Props extends /* @vue-ignore */ VImgProps {
    src: string
    caption: string
  }

  defineOptions({ inheritAttrs: false })
  defineProps<Props>()
</script>
```

`v-img` is not the root element here, so the remaining props reach it through `v-bind="$attrs"`. `inheritAttrs: false` keeps them off the `<figure>`.

### Declaring all props

Without `@vue-ignore`, every Vuetify prop becomes a prop of the wrapper. This is useful when the wrapper reads several of them. Use `Omit` to leave out the props that the wrapper sets itself.

```html { resource="src/components/AppPagination.vue" }
<template>
  <div class="d-flex">
    <v-pagination v-bind="{ ...$attrs, ...props }" total-visible="7" />
    <div class="text-center">Page {{ modelValue }} of {{ length }}</div>
  </div>
</template>

<script setup lang="ts">
  import type { VPaginationProps } from 'vuetify/types'

  defineOptions({ inheritAttrs: false })

  type BaseProps = Omit<VPaginationProps, 'totalVisible'>
  const props = withDefaults(defineProps<BaseProps>(), {
    // booleans you never set in global config or v-defaults-provider can be skipped,
    // unless `false` differs from unset, e.g. `rounded`
    border: undefined,
    disabled: undefined,
    rounded: undefined,
    showFirstLastPage: undefined,
    style: undefined,
    tile: undefined,
  })
</script>
```

Vue sets missing boolean props to `false`, which would override defaults from the global configuration and [v-defaults-provider](/components/defaults-providers/). Give props that accept a boolean an `undefined` default, including the ones you redeclare next to `@vue-ignore`. `style` needs it too, because its type allows `false`.

To support `v-model`, a wrapper that declares `modelValue` has to bind `$attrs` with `inheritAttrs: false`, even when the Vuetify component is the root. Vue does not pass `onUpdate:modelValue` through on its own once `modelValue` is declared.

Vue cannot compile `VTextFieldProps`, `VSelectProps` and `VTimeInputProps` this way. Keep `@vue-ignore` for these.

### Typing events

Listeners and `v-model` reach the Vuetify component through `$attrs`, but their types are missing on the wrapper. Use `EmitsToProps` to add them.

```html { resource="src/components/AppTextField.vue" }
<template>
  <v-text-field :counter="maxLength" />
</template>

<script setup lang="ts">
  import type { EmitsToProps } from 'vue'
  import type { VTextFieldEmits, VTextFieldProps } from 'vuetify/types'

  const { maxLength = 120 } = defineProps<
    & (/* @vue-ignore */ VTextFieldProps)
    & (/* @vue-ignore */ EmitsToProps<VTextFieldEmits>)
    & { maxLength?: number }
  >()
</script>
```

Do not pass `VTextFieldEmits` to `defineEmits()`. Vue removes declared events from `$attrs`, and their listeners no longer reach `v-text-field`.
