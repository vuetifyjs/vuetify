---
meta:
  title: Flex
  description: Flex helper classes allow you to modify flexbox parents and children.
  keywords: flex helper classes, flex classes, vuetify flex
related:
  - /styles/display/
  - /components/grids/
  - /styles/css-reset/
features:
  report: true
---

# Flex

Control the layout of flex containers with alignment, justification and more with responsive flexbox utilities.

<PageFeatures />

Classes for the flex container:

| Class | Properties |
| - | - |
| **d-flex** | display: flex; |
| **d-inline-flex** | display: inline-flex; |
| **flex-row** | flex-direction: row; |
| **flex-row-reverse** | flex-direction: row-reverse; |
| **flex-column** | flex-direction: column; |
| **flex-column-reverse** | flex-direction: column-reverse; |
| **flex-wrap** | flex-wrap: wrap; |
| **flex-nowrap** | flex-wrap: nowrap; |
| **flex-wrap-reverse** | flex-wrap: wrap-reverse; |
| **justify-start** | justify-content: flex-start; |
| **justify-end** | justify-content: flex-end; |
| **justify-center** | justify-content: center; |
| **justify-space-between** | justify-content: space-between; |
| **justify-space-around** | justify-content: space-around; |
| **justify-space-evenly** | justify-content: space-evenly; |
| **justify-items-start** | justify-items: flex-start; |
| **justify-items-end** | justify-items: flex-end; |
| **justify-items-center** | justify-items: center; |
| **justify-items-stretch** | justify-items: stretch; |
| **align-start** | align-items: flex-start; |
| **align-end** | align-items: flex-end; |
| **align-center** | align-items: center; |
| **align-baseline** | align-items: baseline; |
| **align-stretch** | align-items: stretch; |
| **align-content-start** | align-content: flex-start; |
| **align-content-end** | align-content: flex-end; |
| **align-content-center** | align-content: center; |
| **align-content-space-between** | align-content: space-between; |
| **align-content-space-around** | align-content: space-around; |
| **align-content-space-evenly** | align-content: space-evenly; |
| **align-content-stretch** | align-content: stretch; |

{ collapsible }

Classes for flex items:

| Class | Properties |
| - | - |
| **flex-fill** | flex: auto; |
| **flex-1-1** | flex: auto; |
| **flex-1-0** | flex: 1 0 auto; |
| **flex-0-1** | flex: 0 auto; |
| **flex-0-0** | flex: none; |
| **flex-1-1-0** | flex: 1 1 0; |
| **flex-1-0-0** | flex: 1 0 0; |
| **flex-0-1-0** | flex: 0 1 0; |
| **flex-0-0-0** | flex: 0 0 0; |
| **flex-1-1-100** | flex: 100%; |
| **flex-1-0-100** | flex: 1 0 100%; |
| **flex-0-1-100** | flex: 0 100%; |
| **flex-0-0-100** | flex: 0 0 100%; |
| **flex-grow-0** | flex-grow: 0; |
| **flex-grow-1** | flex-grow: 1; |
| **flex-shrink-0** | flex-shrink: 0; |
| **flex-shrink-1** | flex-shrink: 1; |
| **align-self-auto** | align-self: auto; |
| **align-self-start** | align-self: flex-start; |
| **align-self-end** | align-self: flex-end; |
| **align-self-center** | align-self: center; |
| **align-self-baseline** | align-self: baseline; |
| **align-self-stretch** | align-self: stretch; |
| **order-first** | order: -1; |
| **order-0** | order: 0; |
| **order-1** | order: 1; |
| **order-2** | order: 2; |
| **order-3** | order: 3; |
| **order-4** | order: 4; |
| **order-5** | order: 5; |
| **order-6** | order: 6; |
| **order-7** | order: 7; |
| **order-8** | order: 8; |
| **order-9** | order: 9; |
| **order-10** | order: 10; |
| **order-11** | order: 11; |
| **order-12** | order: 12; |
| **order-last** | order: 13; |

{ collapsible }

All classes have responsive variants, such as `d-md-flex` or `justify-sm-center`.

Gap classes are on the [Spacing](/styles/spacing/) page.

<PromotedEntry />

## Usage

Using `display` utilities you can turn any element into a flexbox container transforming **direct children elements** into flex items. Using additional flex property utilities, you can customize their interaction even further.

<ExamplesExample file="flex/flexbox" />

<ExamplesExample file="flex/flexbox-inline" />

You can also customize flex utilities to apply based upon various breakpoints.

### Caveats

::: info
It is important to note that using any of the display classes above will result in any display style previously added being overwritten. This is because of the classes using `!important` in their display styling.
:::

## Flex shorthand

The flex utility classes can be used to modify the **flex** css property. This makes it easy to position flex items within a flex container.

<ExamplesExample file="flex/flex-flex" />

## Flex direction

By default, `d-flex` applies `flex-direction: row` and can generally be omitted. However, there may be situations where you need to explicitly define it.

<ExamplesExample file="flex/flex-direction" />

The `flex-column` and `flex-column-reverse` utility classes can be used to change the orientation of the flexbox container.

<ExamplesExample file="flex/flex-column" />

## Flex justify

The `justify-content` flex setting can be changed using the flex justify classes. This by default will modify the flexbox items on the **x-axis** but is reversed when using `flex-direction: column`, modifying the **y-axis**. Choose from `start` (browser default), `end`, `center`, `space-between`, `space-around`, or `space-evenly`.

<ExamplesExample file="flex/flex-justify" />

## Flex align

The `align-items` flex setting can be changed using the flex align classes. This by default will modify the flexbox items on the **y-axis** but is reversed when using `flex-direction: column`, modifying the **x-axis**. Choose from `start`, `end`, `center`, `baseline`, or `stretch` (browser default).

<ExamplesExample file="flex/flex-align" />

## Flex align self

The `align-self` flex setting can be changed using the flex align-self classes. This by default will modify individual flexbox items across the **y-axis** but is reversed when using `flex-direction: column`, modifying the **x-axis**. Choose from `start`, `end`, `center`, `baseline`, `stretch`, or `auto` (browser default, applies align-items property from flex container).

<ExamplesExample file="flex/flex-align-self" />

## Auto margins

Using the margin helper classes in a flexbox container, you can control the positioning of flex items on the **x-axis** or **y-axis** when using `flex-row` or `flex-column` respectively.

<ExamplesExample file="flex/margins" />

### Using align-items

Mixing `flex-direction: column` and `align-items`, you can utilize `.mt-auto` and `.mb-auto` helper classes to adjust flex item positioning.

<ExamplesExample file="flex/margins-align-items" />

## Flex wrap

By default `.d-flex` does not provide any wrapping (behaves similarly to `flex-wrap: nowrap`). This can be modified by applying flex-wrap helper classes in the format `flex-{condition}` where condition can be `nowrap`, `wrap`, or `wrap-reverse`.

<ExamplesExample file="flex/flex-nowrap" />

<ExamplesExample file="flex/flex-wrap" />

<ExamplesExample file="flex/flex-wrap-reverse" />

These helper classes can also be applied in the format `flex-{breakpoint}-{condition}` to create more responsive variations based on breakpoints. The following combinations are available:

## Flex order

You can change the visual order of flex items with the `order` utilities.

<ExamplesExample file="flex/flex-order" />

## Flex align content

The `align-content` flex setting can be changed using the flex align-content classes. This by default will modify the wrapped flexbox content across the **y-axis** but is reversed when using `flex-direction: column`, modifying the **x-axis**. Choose from `start`, `end`, `center`, `space-between`, `space-around`, `space-evenly` or `stretch` (browser default).

<ExamplesExample file="flex/flex-align-content" />

## Flex grow and shrink

Vuetify has helper classes for applying grow and shrink manually. These can be applied by adding the helper class in the format `flex-{condition}-{value}`, where condition can be either `grow` or `shrink` and value can be either `0` or `1`. The condition `grow` will permit an element to grow to fill available space, whereas `shrink` will permit an element to shrink down to only the space needs for its contents. However, this will only happen if the element must shrink to fit their container such as a container resize or being effected by a `flex-grow-1`. The value `0` will prevent the condition from occurring whereas `1` will permit the condition. The following classes are available:

<ExamplesExample file="flex/grow-shrink" />

These helper classes can also be applied in the format `flex-{breakpoint}-{condition}-{state}` to create more responsive variations based on breakpoints. The following combinations are available:
