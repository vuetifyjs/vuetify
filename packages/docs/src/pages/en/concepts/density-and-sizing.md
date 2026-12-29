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

To apply the same density across the application, set the prop in [global defaults](/features/global-configuration/).

**Example**

The following example shows the density for various components:

<ExamplesExample file="concepts/density" preview />

::: warning

Not all components have a default transition that animates height when changing density.

:::

### Combined

Combine the **size** and **density** props to easily change the overall size of a component.

**Example**

The following example shows the size and density for various components:

<ExamplesExample file="concepts/density-and-size" preview />

### Customizing density

The space removed by each density is set with [SASS variables](/features/sass-variables/#usage) such as `$button-density`, `$list-density` or `$table-density`. The values are multiples of `$spacer` (4px) added to the component's height, padding or gap.

<details>
<summary>Default values</summary>

| Variable                              | default | comfortable | compact |
|---------------------------------------|---------|-------------|---------|
| `$alert-density`                      | 0       | -1          | -2      |
| `$avatar-density`                     | 0       | -1          | -2      |
| `$banner-density`                     | 0       | -1          | -2      |
| `$breadcrumbs-density`                | 0       | -1          | -2      |
| `$button-density`                     | 0       | -2          | -3      |
| `$button-icon-density`                | 3       | 0           | -2      |
| `$button-stacked-density`             | 0       | -4          | -6      |
| `$chip-density`                       | 0       | -1          | -2      |
| `$color-input-pip-density`            | 0       | -2          | -3      |
| `$command-palette-density`            | 0       | -1          | -2      |
| `$grid-density`                       | 0       | -1          | -2      |
| `$input-density`                      | 0       | -2          | -4      |
| `$list-density`                       | 0       | -1          | -2      |
| `$selection-control-density`          | 0       | -1          | -3      |
| `$table-density`                      | 0       | -2          | -4      |
| `$tabs-density`                       | 0       | -1          | -3      |
| `$time-picker-controls-field-density` | 0       | -4          | -6      |
| `$video-density`                      | 0       | -1          | -2      |

</details>

Use `$input-density` to change the scale for text fields, selects and other inputs. Your map replaces the original, so keep all three keys:

```scss { resource="src/styles/settings.scss" }
@use 'vuetify/settings' with (
  // field height = $field-control-height (56px) + value * $spacer (4px)
  $input-density: (
    'default': 0,      // 56px
    'comfortable': -1, // 52px, originally 48px
    'compact': -2,     // 48px, originally 40px
  ),
);
```
