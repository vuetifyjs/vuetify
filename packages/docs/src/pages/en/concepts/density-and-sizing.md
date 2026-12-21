---
meta:
  nav: Density and sizing
  title: Density and sizing
  description: Density and sizing
  keywords: density, sizing
related:
  - /components/buttons/
  - /components/chips/
  - /components/lists/
---

# Density and sizing

The **size** and **density** props are used to reduce the overall space a component takes up, and sometimes font-size, height, padding, and margins.

<PageFeatures />

<PromotedEntry />

## Guide

The **size** and **density** props are used to reduce the overall space a component takes up, and sometimes font-size, height, padding, and margins.

### Size

This property reduces or increases the width and height a component takes up, as well as font-size.

- x-small
- small
- default
- large
- x-large

**Example**

The following example shows the size for various components:

<ExamplesExample file="concepts/size" preview />

### Density

Reduces vertical padding and sometimes font size. Square/round components like icons will also reduce horizontal padding.

- default
- comfortable
- compact

**Example**

The following example shows the density for various components:

<ExamplesExample file="concepts/density" preview />

::: warning

Not all components have a default transition that animates height when changing density.

:::

#### Customizing density

Use [global defaults](/features/global-configuration/) to choose an existing density, such as `VTextField: { density: 'compact' }`. To change how much space each density uses, configure the component's [SASS variables](/features/sass-variables/#usage) instead.

For example, text fields use `$input-density`. Its values are multiples of `$spacer` (4px by default), not target heights. This example reduces the input control height by 4px for **comfortable** and 8px for **compact**, relative to **default**:

```scss { resource="src/styles/settings.scss" }
@use 'vuetify/settings' with (
  $input-density: (
    'default': 0,
    'comfortable': -1,
    'compact': -2,
  ),
);
```

### Combined

Combine the **size** and **density** props to easily change the overall size of a component.

**Example**

The following example shows the size and density for various components:

<ExamplesExample file="concepts/density-and-size" preview />
