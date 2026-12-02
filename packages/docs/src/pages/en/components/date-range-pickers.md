---
emphasized: true
meta:
  title: Date range pickers
  description: The date range picker component lets users select a start and end date with adjacent calendars or vertically scrolling months.
  keywords: date range picker, vuetify date range picker, vue date range picker
related:
  - /components/date-pickers/
  - /components/date-inputs/
  - /components/month-pickers/
features:
  label: 'C: VDateRangePicker'
  github: /components/VDateRangePicker/
  report: true
---

# Date range pickers

The `v-date-range-picker` component lets users select a contiguous date range. It renders two synchronized `v-date-picker` panels side-by-side, or a single column of months with the **scrollable** prop.

<page-features />

::: warning

This feature was introduced in [v4.1.0](/getting-started/release-notes/?version=v4.1.0). Released from labs in [v4.4.0](/getting-started/release-notes/?version=v4.4.0).<br>Versions until **v4.3.6** may require import from `vuetify/labs/VDateRangePicker` (labs).

:::

## Usage

The model value is an array of two dates. Clicking a date sets the start; the next click sets the end. Clicking again starts a new range.

<ExamplesUsage name="v-date-range-picker" />

<PromotedEntry />

## API

| Component | Description |
| - | - |
| [v-date-range-picker](/api/v-date-range-picker/) | Primary Component |
| [v-date-picker](/api/v-date-picker/) | Underlying calendar panel |

<ApiInline hide-links />

## Guide

The component shares a range selection across its calendars. In the two-panel layout, it forces `multiple="range"`, hides each panel's header, and keeps the right panel one month ahead of the left. Use **independent-months** to navigate the two panels independently.

### Props

#### Scrollable

Use **scrollable** to show months in a single vertically scrolling column. Note: without **min/max**, the list spans from 100 years back to 52 years ahead.

<ExamplesExample file="v-date-range-picker/prop-scrollable" />

### Misc

#### Presets sidebar

A common pattern is to pair the range picker with a list of presets (last 7 days, this month, etc.). Compose them in a flex container — the picker stays self-contained and the list drives the range externally.

<ExamplesExample file="v-date-range-picker/misc-presets" />

#### Full layout

You can easily achieve typical layout with a presets sidebar and a footer with readonly inputs.

<ExamplesExample file="v-date-range-picker/misc-full-layout" />
