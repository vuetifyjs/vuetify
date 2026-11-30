---
emphasized: true
meta:
  nav: Material 3 date pickers
  title: Material Design 3 date pickers
  description: Align v-date-picker with the Material Design 3 spec using SASS variables.
  keywords: material design 3, md3, date picker, sass variables
related:
  - /components/date-pickers/
  - /components/date-inputs/
  - /features/md3-button-sizes/
features:
  report: true
---

# Material Design 3 date pickers

`v-date-picker` keeps the sizes and typography it shipped with in v3. SASS variables let you switch it to the [Material Design 3](https://m3.material.io/components/date-pickers/specs) look: a 360px surface, 48px day cells with 40px day buttons, a sentence-case title and larger corners.

<PageFeatures />

::: warning

This feature requires [v4.4.0](/getting-started/release-notes/?version=v4.4.0)

:::

::: info

This page requires a SASS setup, see [SASS variables](/features/sass-variables/).

:::

## Variables

All variables default to the current look. The `$picker-title-*` and `$picker-border-radius` variables also apply to `v-time-picker`, `v-color-picker` and `v-month-picker`.

| Variable                                 | Default         | Material Design 3 |
|------------------------------------------|-----------------|-------------------|
| `$picker-border-radius`                  | `4px`           | `28px`            |
| `$picker-title-font-size`                | `.75rem`        | `.875rem`         |
| `$picker-title-font-weight`              | `400`           | `500`             |
| `$picker-title-letter-spacing`           | `.1666666667em` | `.0071428571em`   |
| `$picker-title-line-height`              | `null`          | `1.25rem`         |
| `$picker-title-text-transform`           | `uppercase`     | `none`            |
| `$date-picker-width`                     | `328px`         | `360px`           |
| `$date-picker-show-week-width`           | `368px`         | `400px`           |
| `$date-picker-controls-btn-height`       | `36px`          | `40px`            |
| `$date-picker-controls-font-weight`      | `400`           | `500`             |
| `$date-picker-controls-letter-spacing`   | `initial`       | `.0071428571em`   |
| `$date-picker-month-font-size`           | `.875rem`       | `1rem`            |
| `$date-picker-month-btn-size`            | `.875rem`       | `1rem`            |
| `$date-picker-month-day-size`            | `40px`          | `44px`            |
| `$date-picker-month-day-btn-size`        | `36px`          | `40px`            |
| `$date-picker-month-day-btn-font-weight` | `null`          | `400`             |
| `$date-picker-month-day-btn-line-height` | `null`          | `1.5rem`          |
| `$date-picker-month-day-btn-text-box`    | `null`          | `trim-both cap alphabetic` |
| `$date-picker-years-gap`                 | `8px 24px`      | `16px 0`          |
| `$date-picker-years-padding-inline`      | `32px`          | `12px`            |
| `$date-picker-years-btn-width`           | `null`          | `72px`            |
| `$date-picker-years-btn-font-size`       | `null`          | `1rem`            |
| `$date-picker-years-btn-font-weight`     | `null`          | `400`             |

`$date-picker-month-day-size` excludes the 2px cell padding on each side, so `44px` gives the 48px cell from the spec.

`$date-picker-month-day-btn-text-box` centers the digits on their cap height instead of the line box. Browsers without [text-box](https://developer.mozilla.org/en-US/docs/Web/CSS/text-box) support ignore it.

<details>
<summary>Material Design 3</summary>

```scss { resource="src/styles/settings.scss" }
@use 'vuetify/settings' with (
  $picker-border-radius: 28px,
  $picker-title-font-size: .875rem,
  $picker-title-font-weight: 500,
  $picker-title-letter-spacing: .0071428571em,
  $picker-title-line-height: 1.25rem,
  $picker-title-text-transform: none,
  $date-picker-width: 360px,
  $date-picker-show-week-width: 400px,
  $date-picker-controls-btn-height: 40px,
  $date-picker-controls-font-weight: 500,
  $date-picker-controls-letter-spacing: .0071428571em,
  $date-picker-month-font-size: 1rem,
  $date-picker-month-btn-size: 1rem,
  $date-picker-month-day-size: 44px,
  $date-picker-month-day-btn-size: 40px,
  $date-picker-month-day-btn-font-weight: 400,
  $date-picker-month-day-btn-line-height: 1.5rem,
  $date-picker-month-day-btn-text-box: trim-both cap alphabetic,
  $date-picker-years-gap: 16px 0,
  $date-picker-years-padding-inline: 12px,
  $date-picker-years-btn-width: 72px,
  $date-picker-years-btn-font-size: 1rem,
  $date-picker-years-btn-font-weight: 400,
  $month-picker-btn-height: 40px,
);
```

</details>

The spec separates the header from the calendar with a divider. Set a [global default](/features/global-configuration/) to turn it on:

```js { resource="src/plugins/vuetify.js" }
export default createVuetify({
  defaults: {
    VDatePicker: { divided: true },
  },
})
```

::: info

Docked pickers, such as the menu of `v-date-input`, use 16px corners in the spec. `$picker-border-radius` sets one value for all pickers, so round the docked ones through nested defaults:

```js { resource="src/plugins/vuetify.js" }
export default createVuetify({
  defaults: {
    VDateInput: {
      VDatePicker: { rounded: 'lg' },
    },
  },
})
```

:::

<!-- TODO: screenshot -->
