---
meta:
  title: Spacing
  description: Spacing helper classes allow you to apply margin or padding to any element in increments from 1 to 5.
  keywords: spacing helper classes, spacing classes, vuetify spacing
related:
  - /styles/elevation/
  - /styles/content/
  - /components/grids/
features:
  report: true
---

# Spacing

Update your layout without creating new classes. Spacing helpers are useful for modifying the padding and margin of an element.

<PageFeatures />

| Class | Properties |
| - | - |
| **ma-{n}** | margin: {n × 4}px; |
| **ma-n{n}** | margin: -{n × 4}px; |
| **ma-auto** | margin: auto; |
| **mx-{n}** | margin-left: {n × 4}px;<br>margin-right: {n × 4}px; |
| **mx-n{n}** | margin-left: -{n × 4}px;<br>margin-right: -{n × 4}px; |
| **mx-auto** | margin-left: auto;<br>margin-right: auto; |
| **my-{n}** | margin-top: {n × 4}px;<br>margin-bottom: {n × 4}px; |
| **my-n{n}** | margin-top: -{n × 4}px;<br>margin-bottom: -{n × 4}px; |
| **my-auto** | margin-top: auto;<br>margin-bottom: auto; |
| **mt-{n}** | margin-top: {n × 4}px; |
| **mt-n{n}** | margin-top: -{n × 4}px; |
| **mt-auto** | margin-top: auto; |
| **mr-{n}** | margin-right: {n × 4}px; |
| **mr-n{n}** | margin-right: -{n × 4}px; |
| **mr-auto** | margin-right: auto; |
| **mb-{n}** | margin-bottom: {n × 4}px; |
| **mb-n{n}** | margin-bottom: -{n × 4}px; |
| **mb-auto** | margin-bottom: auto; |
| **ml-{n}** | margin-left: {n × 4}px; |
| **ml-n{n}** | margin-left: -{n × 4}px; |
| **ml-auto** | margin-left: auto; |
| **ms-{n}** | margin-inline-start: {n × 4}px; |
| **ms-n{n}** | margin-inline-start: -{n × 4}px; |
| **ms-auto** | margin-inline-start: auto; |
| **me-{n}** | margin-inline-end: {n × 4}px; |
| **me-n{n}** | margin-inline-end: -{n × 4}px; |
| **me-auto** | margin-inline-end: auto; |

{ collapsible }

Padding has no negative or `auto` values:

| Class | Properties |
| - | - |
| **pa-{n}** | padding: {n × 4}px; |
| **px-{n}** | padding-left: {n × 4}px;<br>padding-right: {n × 4}px; |
| **py-{n}** | padding-top: {n × 4}px;<br>padding-bottom: {n × 4}px; |
| **pt-{n}** | padding-top: {n × 4}px; |
| **pr-{n}** | padding-right: {n × 4}px; |
| **pb-{n}** | padding-bottom: {n × 4}px; |
| **pl-{n}** | padding-left: {n × 4}px; |
| **ps-{n}** | padding-inline-start: {n × 4}px; |
| **pe-{n}** | padding-inline-end: {n × 4}px; |

Gap classes:

| Class | Properties |
| - | - |
| **ga-{n}** | gap: {n × 4}px; |
| **ga-auto** | gap: auto; |
| **gr-{n}** | row-gap: {n × 4}px; |
| **gr-auto** | row-gap: auto; |
| **gc-{n}** | column-gap: {n × 4}px; |
| **gc-auto** | column-gap: auto; |

`n` goes from `0` to `16`, so `pa-4` is 16px and `mt-n2` is -8px.

All classes have responsive variants, such as `pa-md-4`.

<PromotedEntry />

## Usage

The helper classes apply **margin**, **padding**, or **gap** to an element ranging from _0 to 16_. Each size increment was designed to align with common Material Design spacings. These classes can be applied using the following format `{property}{direction}-{size}`.

<ExamplesExample file="spacing/usage" />

The **property** applies the type of spacing:

- `m` - applies `margin`
- `p` - applies `padding`
- `g` - applies `gap`

The **direction** designates the side the property applies to:

- `t` - applies the spacing for `margin-top` and `padding-top`
- `b` - applies the spacing for `margin-bottom` and `padding-bottom`
- `l` - applies the spacing for `margin-left` and `padding-left`
- `r` - applies the spacing for `margin-right`, `padding-right`, and `row-gap`
- `s` - applies the spacing for `margin-left`/`padding-left` _(in LTR mode)_ and `margin-right`/`padding-right` _(in RTL mode)_
- `e` - applies the spacing for `margin-right`/`padding-right` _(in LTR mode)_ and `margin-left`/`padding-left` _(in RTL mode)_
- `x` - applies the spacing for margin and padding `*-left` and `*-right`
- `y` - applies the spacing for margin and padding `*-top` and `*-bottom`
- `a` - applies the spacing for `margin`, `padding` and `gap` in all directions
- `c` - applies the spacing for `column-gap`

The **size** controls the increment of the property in 4px intervals:

- `0` to `16` - sets the value in 4px steps, from 0 to 64px
- `n1` to `n16` - sets a negative margin, from -4px to -64px
- `auto` - sets `margin` or `gap` to **auto**

## Examples

### Breakpoints

Vuetify comes with a 12 point grid system built using Flexbox. Spacing is used to create specific layouts within an application's content. It consists of 5 media breakpoints used to target specific screen sizes or orientations: **xs**, **sm**, **md**, **lg** and **xl**. The default resolutions are defined below in the _Viewport Breakpoints_ table and can be modified by customizing the [breakpoint service config](/features/display-and-platform/).

<FeaturesBreakpointsTable />

The helper classes apply **margin** or **padding** at a given breakpoint. These classes can be applied using the following format: `{property}{direction}-{breakpoint}-{size}`. This does not apply to **xs** as it is inferred; e.g. `ma-xs-2` equals `ma-2`.

<ExamplesExample file="spacing/breakpoints" />

### Horizontal

Margin helper classes let you easily center content horizontally.

<ExamplesExample file="spacing/horizontal" />

### Gap

Use the gap helper classes to easily apply a gap between content.

<ExamplesExample file="spacing/gap" />

### Negative margin

Margin can also be applied negatively at the same **1 to 16** intervals.

<ExamplesExample file="spacing/negative-margin" />
