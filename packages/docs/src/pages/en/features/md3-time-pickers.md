---
emphasized: true
meta:
  nav: Material 3 time pickers
  title: Material Design 3 time pickers
  description: Align v-time-picker with the Material Design 3 spec using SASS variables.
  keywords: material design 3, md3, time picker, sass variables
related:
  - /components/time-pickers/
  - /features/md3-date-pickers/
  - /features/sass-variables/
features:
  report: true
---

# Material Design 3 time pickers

`v-time-picker` keeps the sizes and typography it shipped with in v3. SASS variables let you switch it to the [Material Design 3](https://m3.material.io/components/time-pickers/specs) look: display-large digits, a 48px dial handle, wider 24-hour fields and 8px corners on fields and the AM/PM selector.

<PageFeatures />

::: warning

This feature requires [v4.4.0](/getting-started/release-notes/?version=v4.4.0)

:::

::: info

This page requires a SASS setup, see [SASS variables](/features/sass-variables/).

:::

## Variables

All variables default to the current look. The picker corners and the sentence-case title come from the shared `$picker-*` variables listed on [Material Design 3 date pickers](/features/md3-date-pickers/). The `$time-picker-title-*` variables override them, because the spec gives the time picker a smaller title than the date picker.

| Variable                                     | Default         | Material Design 3 |
|----------------------------------------------|-----------------|-------------------|
| `$time-picker-title-font-size`               | `null`          | `.75rem`          |
| `$time-picker-title-letter-spacing`          | `null`          | `.0416666667em`   |
| `$time-picker-title-line-height`             | `null`          | `1rem`            |
| `$time-picker-controls-field-font`           | `56px`          | `57px`            |
| `$time-picker-controls-field-font-weight`    | `500`           | `400`             |
| `$time-picker-controls-field-border-radius`  | `null`          | `8px`             |
| `$time-picker-controls-24hr-field-width`     | `null`          | `114px`           |
| `$time-picker-controls-btn-font`             | `56px`          | `57px`            |
| `$time-picker-controls-input-field-font`     | `44px`          | `45px`            |
| `$time-picker-controls-ampm-am-border-radius` | `4px 4px 0 0`  | `8px 8px 0 0`     |
| `$time-picker-controls-ampm-pm-border-radius` | `0 0 4px 4px`  | `0 0 8px 8px`     |
| `$time-picker-ampm-title-font-size`          | `18px`          | `16px`            |
| `$time-picker-indicator-size`                | `40px`          | `48px`            |
| `$time-picker-clock-inner-scale`             | `.62`           | `.683`            |
| `$time-picker-clock-inner-hand-height`       | `14px`          | `12px`            |

`$time-picker-controls-btn-font` sets the size of the `:` separator. `$time-picker-controls-24hr-field-width` applies to the dial variant without seconds. The spec has no seconds, so fields with **use-seconds** keep their current sizes.

`$time-picker-clock-inner-scale` places the 24-hour inner ring of hours relative to the outer one. Move it out with the larger `$time-picker-indicator-size`, so the selected hour doesn't cover its neighbors. `$time-picker-clock-inner-hand-height` keeps the center dot round on the scaled hand, use `8px` divided by the scale.

<details>
<summary>Material Design 3</summary>

```scss { resource="src/styles/settings.scss" }
@use 'vuetify/settings' with (
  $picker-border-radius: 28px,
  $picker-title-font-weight: 500,
  $picker-title-text-transform: none,
  $time-picker-title-font-size: .75rem,
  $time-picker-title-letter-spacing: .0416666667em,
  $time-picker-title-line-height: 1rem,
  $time-picker-controls-field-font: 57px,
  $time-picker-controls-field-font-weight: 400,
  $time-picker-controls-field-border-radius: 8px,
  $time-picker-controls-24hr-field-width: 114px,
  $time-picker-controls-btn-font: 57px,
  $time-picker-controls-input-field-font: 45px,
  $time-picker-controls-ampm-am-border-radius: 8px 8px 0 0,
  $time-picker-controls-ampm-pm-border-radius: 0 0 8px 8px,
  $time-picker-ampm-title-font-size: 16px,
  $time-picker-indicator-size: 48px,
  $time-picker-clock-inner-scale: .683,
  $time-picker-clock-inner-hand-height: 12px,
);
```

</details>

<!-- TODO: screenshot -->
