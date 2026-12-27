---
meta:
  nav: Pagination
  title: Pagination component
  description: The pagination component is used to separate long sets of data so that it is easier for a user to consume information.
  keywords: pagination, vuetify pagination component, vue pagination component
related:
  - /components/data-tables/basics/
  - /components/tables/
features:
  figma: true
  label: 'C: VPagination'
  report: true
  github: /components/VPagination/
---

# Pagination

The `v-pagination` component is used to separate long sets of data so that it is easier for a user to consume information.

<PageFeatures />

## Usage

Pagination by default displays the number of pages based on the set **length** prop, with **prev** and **next** buttons surrounding to help you navigate. Depending on the length provided, the pagination component will automatically scale. To maintain the current page, simply supply a **v-model** attribute.

<ExamplesUsage name="v-pagination" />

<PromotedEntry />

## API

| Component | Description |
| - | - |
| [v-pagination](/api/v-pagination/) | Primary Component |

<ApiInline hide-links />

## Examples

### Props

#### Rounded

The **rounded** prop allows you to render pagination buttons with alternative styles.

<ExamplesExample file="v-pagination/prop-rounded" />

#### Disabled

Pagination items can be manually deactivated using the **disabled** prop.

<ExamplesExample file="v-pagination/prop-disabled" />

#### Icons

Previous and next page icons can be customized with the **prev-icon** and **next-icon** props.

<ExamplesExample file="v-pagination/prop-icons" />

#### Total visible

By default, pagination shows as many page buttons as fit its container and recalculates when the container resizes. Set **total-visible** to show a fixed number of buttons instead. The container width no longer affects it, so make sure the buttons fit.

<ExamplesExample file="v-pagination/prop-total-visible" />

#### Links

Use **to** to render buttons as router links that can be bookmarked, opened in a new tab and crawled. It receives a page number and returns a router location. Clicks navigate instead of updating the model, so read the current page from the route. Keyboard arrows still emit `update:modelValue`. In apps without a router, use **href** to render plain links.

<ExamplesExample file="v-pagination/prop-to" />

### Slots

#### Previous and next

Use the **prev** and **next** slots to render labeled buttons. Slot props carry the click handler, disabled state and an icon that flips in RTL.

<ExamplesExample file="v-pagination/slot-prev-next" />
