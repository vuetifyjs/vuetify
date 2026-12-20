---
layout: blog
meta:
  title: November 2026 Update
  description: v4.4.0 moves every labs component into the core, adds drag and drop, and makes type-checking much faster. Check what changed before you update.
  keywords: Vuetify November 2026, Vuetify v4.4.0, Arbiter, Vuetify0, TypeScript, VMap, v-drag
---

<script setup>
  import { computed } from 'vue'
  import { useTheme } from 'vuetify'

  const theme = useTheme()

  const zerologo = computed(() => {
    return `https://cdn.vuetifyjs.com/docs/images/one/logos/vzero-logo-${theme.current.value.dark ? 'dark' : 'light'}.png`
  })
  const vuetifylogo = computed(() => {
    return `https://cdn.vuetifyjs.com/docs/images/one/logos/vuetify-logo-${theme.current.value.dark ? 'dark' : 'light'}.png`
  })
</script>

# November 2026 Update

Welcome to the November update. Most of what went into [v4.4.0 Arbiter](#in-4-4) was merged this month, and the release followed on December 8. This post covers it: what to check before you update, how the new type declarations make type-checking much faster, drag and drop, and 15 components out of labs. Four v4.3.x patches, Vuetify0 v1.4.0 and a new Nuxt module release came out along the way.

![Hero image for November update](https://cdn.vuetifyjs.com/docs/images/blog/november-2026-update/november-hero.png "November hero image"){ height=112 }

🖊️ Jacek Czarniecki • 📅 December 15, 2026

<PromotedEntry />

---

## November in numbers

**42 merged PRs** in the framework repo, **5 releases**, **43 issues closed** and **27 opened**. [Vuetify0](https://0.vuetifyjs.com/) merged 27 PRs and shipped three releases, headlined by [v1.4.0](https://0.vuetifyjs.com/releases/?version=v1.4.0). The Nuxt module merged 4 PRs and shipped [v1.0.0-rc.7](https://github.com/vuetifyjs/nuxt-module/releases/tag/v1.0.0-rc.7).

---

## Thank you, sponsors { #thank-you-sponsors }

Before we dig in, a big thank you to the companies that back Vuetify every single month. Our top and Platinum sponsors are below, and everyone else is on our [sponsors page](/introduction/sponsors-and-backers/). You're the reason we get to keep doing this.

<SponsorSponsors tier="-2" />

<SponsorSponsors tier="1" />

<br>

<SponsorSponsors tier="2" />

---

## Table of Contents

* [Before you update](#before-you-update)
* [Spotlight: types you can read](#spotlight)
* [v4.4.0 Arbiter](#in-4-4)
  * [Out of labs](#out-of-labs)
  * [Drag, swipe and passwords](#drag-swipe-passwords)
  * [Colors and pickers](#colors-and-pickers)
* [v4.3.x and v3.13.x](#patches)
* [Vuetify0 Progress Update](#vuetify0-progress)
* [Nuxt module](#ecosystem)
* [What's Next](#whats-next)

---

## Before you update { #before-you-update }

v4.4.0 moves 15 components and `v-touch-hold` out of labs, and some changed their API on the way out.

* **Importing from `vuetify/labs`?** Switch to `vuetify/components`, and `vuetify/directives` for `v-touch-hold`.

  ```diff
  - import { VMap } from 'vuetify/labs/VMap'
  + import { VMap } from 'vuetify/components'
  ```

* **VMaskInput with a preset such as `mask="phone"`?** Write the pattern out: `mask="(###) ### - ####"`. Custom tokens take a `pattern` regex instead of `test` ([#23466](https://github.com/vuetifyjs/vuetify/pull/23466)).
* **Parsing the VMaskInput model in your code?** It can now contain `_`. Deleting a character in the middle no longer shifts the rest, it leaves a gap that the next keystroke fills: `(555) 123-4567` becomes `(555) _23-4567`, not `(555) 234-567_` ([#23466](https://github.com/vuetifyjs/vuetify/pull/23466)).
* **Using the `header` slot of VVideo?** Rename it to `overlay`. It covers the whole video, not just the top edge, so place your content with `align-self-start` ([6e05804](https://github.com/vuetifyjs/vuetify/commit/6e0580432246d49e667a21bd01a4abc25fdf4550)).
* **VFileUpload `subtitle`?** It shows below the title at every density now. Check CSS that targets `.v-file-upload-dropzone > .v-file-upload-title` ([#23333](https://github.com/vuetifyjs/vuetify/pull/23333), thanks [morimorimokenpi](https://github.com/morimorimokenpi)).

---

## Spotlight: types you can read { #spotlight }

The main consumer of Vuetify's types is the TypeScript engine in your IDE and CI pipeline. Until v4.4.0, those types were inferred from each component's runtime props, and TypeScript never complained that they weren't optimized. It just used more CPU and RAM, and that need kept growing as Vuetify added components through 2025 and 2026.

Since v4.4.0, each component has a declaration file written by hand next to its source, with a flat interface such as `VTextFieldProps`. Your editor shows the props as they are, and type-checking has far less to do ([#23266](https://github.com/vuetifyjs/vuetify/pull/23266)):

| Your app imports | Before | After |
|------------------|--------|-------|
| `createVuetify()` | 1.43 s, 603 MB | 0.40 s, 165 MB |
| `VSelect` only | 0.67 s, 222 MB | 0.41 s, 140 MB |

Measured as consumer type-checking with `skipLibCheck: true`. The bundled declaration files went from 15.8 MB to 0.75 MB, and the npm package is over 20 MB smaller overall.

### Wrapping components

Separate type declarations also let us improve the experience for developers of larger projects that wrap and augment framework components. Wrapping is a common technique that makes a project more resilient: when the app uses its own `xyz-text-field` instead of `v-text-field` directly, a Vuetify upgrade or a design change touches one file instead of every usage.

The new `vuetify/types` entry exports `VXProps`, `VXSlots` and `VXEmits` for each component. A wrapper can change how the component looks or behaves, and its users still get the full typing of the original:

```html
<template>
  <v-text-field :counter="maxLength">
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

`/* @vue-ignore */` is still needed, because the Vue compiler turns every prop in `defineProps<Props>()` into a runtime prop. Every unset boolean would then reach `v-text-field` as `false` and override your [global defaults](/features/global-configuration/). With the comment, Vuetify props stay type-only and pass through as attributes. [Component augmentation](/features/component-augmentation/) covers the details. Labs components aren't in `vuetify/types` yet.

### How it went

Getting there took persistence more than cleverness: a declaration file for every component, and a decision to make in almost each of them. The first measurements proved the direction would yield meaningful improvements, and that kept us focused through half a dozen rebases and a few patches for memory leaks.

The part I value most came out of it almost for free. Every change to a component's props, events or slots is now a visible change to its declaration file, and lint fails when the declarations and the source drift apart. Unnoticed contract changes weren't a concern we had, but this plays well with any large-scale refactoring ahead.

**Details:**

* [Component augmentation](/features/component-augmentation/)
* [v4.4.0 release notes](/getting-started/release-notes/?version=v4.4.0)

---

## v4.4.0 Arbiter { #in-4-4 }

<AppFigure :src="vuetifylogo" alt="Vuetify logo" width="200" height="auto" class="mx-auto mt-4" title="Vuetify Logo" />

<br>

[v4.4.0](/getting-started/release-notes/?version=v4.4.0) shipped on December 8. Most of it was merged in November, so it gets its place here.

### Out of labs { #out-of-labs }

Labs is where new components settle before they get the semver promise. v4.4.0 empties it: the media players VAudio and VVideo, the date and time inputs VTimeInput, VMonthPicker, VDateRangePicker and VMaskInput, the charts VPie and VHeatmap, plus VInfiniteCarousel, VCommandPalette, VNavigationBtn, VSplitBtn, VCheckboxGroup, VLoadingIndicator, VMap and the `v-touch-hold` directive.

[VMap](/components/maps/) is the youngest of them, added in v4.3.2. It renders the SVG markup your app provides and makes every shape with an `id` a region: selectable, colored from your data and labelled in a tooltip, with panning and zooming. The `dots` variant draws the same map as a grid of dots, and `markers` pin points that open a popup on click. It's meant for dashboards and region pickers, not as a replacement for GIS libraries: it has no tiles and no geographic coordinates.

<video src="https://cdn.vuetifyjs.com/docs/images/blog/november-2026-update/vmap.webm" aria-label="VMap in the dots variant with markers and an open popup" width="100%" autoplay loop muted playsinline controls></video>

VMaskInput got the most work before its promotion ([#23466](https://github.com/vuetifyjs/vuetify/pull/23466)). Besides the gaps described in [Before you update](#before-you-update), it shows the rest of the format greyed out after the caret while you type. Masks can also be built from segments of varying length with a range, so an IP address can be typed as `192.168.1.1` and each part stays within 0–255. When the format depends on the input, such as a card number that switches to the American Express layout, `mask` accepts a function.

VVideo replaced its `header` slot with `overlay`, which covers the whole video. Its children are centered by default, and `align-self-*` and `ms-auto` move them to any edge or corner.

![VVideo with a title in the top-start corner, a link in the top-end corner and chapter navigation at the bottom](https://cdn.vuetifyjs.com/docs/images/blog/november-2026-update/vvideo-overlay.png "VVideo overlay"){ width=100% }

### Drag, swipe and passwords { #drag-swipe-passwords }

Drag and drop was requested over six years ago ([#12716](https://github.com/vuetifyjs/vuetify/issues/12716)). The native [`draggable`](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Global_attributes/draggable) attribute and its events aren't that painful to use, so it never got high enough on our list. The new [v-drag](/directives/drag/) directive takes the boilerplate away: it moves an element with the pointer or the keyboard, and can limit it to an axis, a parent, a grid step or a handle. [v-drop](/directives/drop/) saves even more code with drop validation, which has little reason to sit next to your business logic: `canDrop` decides which items a zone accepts ([#23452](https://github.com/vuetifyjs/vuetify/pull/23452)).

[VSwipe](/components/swipe/) is built on `v-drag`. Wrap a list item or a card, and users can swipe it away or reveal the actions behind it. `trigger-delay` makes them hold past the threshold for a moment before the action fires, which guards against accidental swipes ([#23458](https://github.com/vuetifyjs/vuetify/pull/23458)).

<video src="https://cdn.vuetifyjs.com/docs/images/blog/november-2026-update/vswipe.webm" aria-label="List items swiped away to dismiss and swiped to reveal actions" width="100%" autoplay loop muted playsinline controls></video>

[VPasswordInput](/components/password-inputs/) is a text field with a show/hide toggle and an optional strength meter ([#23455](https://github.com/vuetifyjs/vuetify/pull/23455)).

### Colors and pickers { #colors-and-pickers }

Color props accept more than theme names and hex values. Gradients and `url()` images go to the background, and `oklch()`, `light-dark()`, `color-mix()`, `contrast-color()` and `color(display-p3 …)` work as colors ([#23348](https://github.com/vuetifyjs/vuetify/pull/23348)).

![Buttons and cards colored with a linear-gradient, an oklch() color and a light-dark() color](https://cdn.vuetifyjs.com/docs/images/blog/november-2026-update/color-gradients.png "CSS colors"){ width=100% }

VDatePicker and VTimePicker can switch to [Material Design 3](/features/md3-date-pickers/) sizes and typography through SASS variables. [VDateRangePicker](/components/date-range-pickers/) gets a `scrollable` month view: a single column of months, as in the MD3 mobile layout ([#23361](https://github.com/vuetifyjs/vuetify/pull/23361), thanks [ardaalkan](https://github.com/ardaalkan)). The VTimePicker clock can be operated from the keyboard ([#22604](https://github.com/vuetifyjs/vuetify/pull/22604), thanks [ikushum](https://github.com/ikushum)).

<video src="https://cdn.vuetifyjs.com/docs/images/blog/november-2026-update/md3-pickers.webm" aria-label="VDatePicker and VTimePicker with MD3 sizes and typography" width="100%" autoplay loop muted playsinline controls></video>

Smaller additions include a `draggable` VSlideGroup that scrolls when dragged with a mouse ([9172249](https://github.com/vuetifyjs/vuetify/commit/9172249a6c02ae8b3c51c995d4110515b9c41bea)), a per-column initial sort order in VDataTable ([#23380](https://github.com/vuetifyjs/vuetify/pull/23380), thanks [ardaalkan](https://github.com/ardaalkan)), a `no-flip` prop that keeps menus and tooltips on their side instead of flipping to the opposite one ([#22642](https://github.com/vuetifyjs/vuetify/pull/22642), thanks [mattgilbertnet](https://github.com/mattgilbertnet)) and a `segmented` VList.

<video src="https://cdn.vuetifyjs.com/docs/images/blog/november-2026-update/segmented-list.webm" aria-label="Segmented VList with items as separate rounded surfaces" width="100%" autoplay loop muted playsinline controls></video>

**Details:**

* [v4.4.0 release notes](/getting-started/release-notes/?version=v4.4.0)
* [MD3 date pickers](/features/md3-date-pickers/) · [MD3 time pickers](/features/md3-time-pickers/)

---

## v4.3.x and v3.13.x { #patches }

These fixes shipped in v4.3.x patches and are part of v4.4.0 too:

| Version | Fix | Link |
|---------|-----|------|
| v4.3.4 | Forms with many fields mount as fast as in v4.2.x, because idle field loaders no longer force a layout | [#23394](https://github.com/vuetifyjs/vuetify/pull/23394), thanks [lazerg](https://github.com/lazerg) |
| v4.3.4 | Menus taller than the window settle at fractional display scaling, such as 125% on Windows, instead of looping on ResizeObserver errors | [5f5faf5](https://github.com/vuetifyjs/vuetify/commit/5f5faf5bb90cf43583cbb5126c54306536aee259) |
| v4.3.3 | Disabled fields, and fields in a disabled or readonly form, don't take a value picked from a menu kept open by the app | [#23375](https://github.com/vuetifyjs/vuetify/pull/23375), thanks [Xapollon430](https://github.com/Xapollon430) |
| v4.3.4 | VDialog with `close-on-back` closes on Back from the first page of a visit | [#23334](https://github.com/vuetifyjs/vuetify/pull/23334), thanks [veardk](https://github.com/veardk) |
| v4.3.4 | Clicking outside a menu closes it while an overlay inside it is open | [#23400](https://github.com/vuetifyjs/vuetify/pull/23400), thanks [KrushnXGIT](https://github.com/KrushnXGIT) |
| v4.3.5 | An overlay opened from another overlay respects its `z-index` | [#23414](https://github.com/vuetifyjs/vuetify/pull/23414) |
| v4.3.3 | Date differences are correct across daylight saving time, including the day count in the VDatePicker range header | [3d23fbd](https://github.com/vuetifyjs/vuetify/commit/3d23fbdd81ca88845b9f8137ccd12277911cd327), [#23358](https://github.com/vuetifyjs/vuetify/pull/23358), thanks [b84330808](https://github.com/b84330808) |
| v4.3.4 | Escape in a VSnackbar reaches the dialog below it | [#23396](https://github.com/vuetifyjs/vuetify/pull/23396), thanks [lazerg](https://github.com/lazerg) |
| v4.3.6 | Select menus attached to a navigation drawer scroll | [4cf555e](https://github.com/vuetifyjs/vuetify/commit/4cf555e007782e945842fa46cb69bd9a4058dcab) |
| v3.13.8 | Focus that escapes a dialog's focus trap is pulled back | [#23368](https://github.com/vuetifyjs/vuetify/pull/23368), thanks [educbraga](https://github.com/educbraga) |

The patches also include a11y fixes for reduced motion in VMessages and for forced-colors mode in VBtnGroup and VProgressCircular.

**Details:**

* [v4.3.6](/getting-started/release-notes/?version=v4.3.6) · [v4.3.5](/getting-started/release-notes/?version=v4.3.5) · [v4.3.4](/getting-started/release-notes/?version=v4.3.4) · [v4.3.3](/getting-started/release-notes/?version=v4.3.3) · [v4.3.2](/getting-started/release-notes/?version=v4.3.2)
* [v3.13.8](/getting-started/release-notes/?version=v3.13.8)

---

## Vuetify0 Progress Update { #vuetify0-progress }

<AppFigure :src="zerologo" alt="Vuetify0 logo" width="200" height="auto" class="mx-auto mt-4" title="Vuetify0 Logo" />

<br>

[v1.4.0](https://0.vuetifyjs.com/releases/?version=v1.4.0) shipped on November 19 with TimePicker and createCalendar, and `useDate` now works without an adapter. The [release post](/blog/announcing-vuetify0-v1-4/) walks through them.

The same release fixes number formatting during server rendering. `locale.n()` used to return the bare number on the server and a formatted one in the browser, so locales with their own digits, such as `ar-EG`, failed hydration. It now formats the same way in both places ([#1161](https://github.com/vuetifyjs/0/pull/1161)).

Two patches came before it. [v1.3.2](https://0.vuetifyjs.com/releases/?version=v1.3.2) makes Carousel autoplay pause while hovered and stay stopped once a user takes over with the keyboard or a drag, and Tour moves its card to the other side when the preferred one doesn't fit. [v1.3.3](https://0.vuetifyjs.com/releases/?version=v1.3.3) brings the key sequence fixes from Vuetify's `useHotkey` over to v0, so sequences hold up with IME input, modifier keys and held keys ([#1153](https://github.com/vuetifyjs/0/pull/1153)).

To try changes before they're released, install nightly builds from `@vuetify/v0-nightly` ([#1071](https://github.com/vuetifyjs/0/pull/1071)).

::: success

**Adopting Vuetify0 for your business?** Teams building production design systems, internal tooling, or product UI on top of Vuetify0 can [reach out](mailto:john@vuetifyjs.com) to talk through adoption, partnership, and roadmap input.

:::

**Details:**

* [Announcing Vuetify0 v1.4](/blog/announcing-vuetify0-v1-4/)
* [v1.4.0](https://github.com/vuetifyjs/0/releases/tag/v1.4.0) · [v1.3.3](https://github.com/vuetifyjs/0/releases/tag/v1.3.3) · [v1.3.2](https://github.com/vuetifyjs/0/releases/tag/v1.3.2)
* [Vuetify0 documentation](https://0.vuetifyjs.com/)

---

## Nuxt module { #ecosystem }

[v1.0.0-rc.7](https://github.com/vuetifyjs/nuxt-module/releases/tag/v1.0.0-rc.7) came out on November 25 with support for v4.3.x, including the components promoted out of labs. It also puts the October fixes on npm: the CSS layer order ([#382](https://github.com/vuetifyjs/nuxt-module/pull/382)) and the composable that shadowed Nuxt's own `useLayout` ([#388](https://github.com/vuetifyjs/nuxt-module/pull/388)).

On Windows, a SASS `configFile` failed to build with "Can't find stylesheet to import". rc.7 passes it to Sass as a file URL, which works on every platform ([#397](https://github.com/vuetifyjs/nuxt-module/pull/397), thanks [haigou-web](https://github.com/haigou-web)). If you use the string date adapter, `vuetifyOptions.date.adapter: 'string'` now sets it up ([#400](https://github.com/vuetifyjs/nuxt-module/pull/400)).

[v1.0.0-rc.8](https://github.com/vuetifyjs/nuxt-module/releases/tag/v1.0.0-rc.8) followed on December 10 with support for v4.4.0.

---

## What's Next { #whats-next .mt-4 }

v-drag and v-drop are the first step toward drag-and-drop sorting. We're building it on top of them: a `sortable` prop for VList and VTreeview, row reordering in VDataTable, and new VSortGroup and VSplitter components.

Two MD3 patterns are taking shape as well: a FAB menu that opens a column of related actions from a floating action button, and a floating toolbar that can collapse into a single button.

As our focus moves toward [v5.0](/introduction/roadmap/), planned for 2027, some of this may land there first. In v5.0, every component will be built on Vuetify0, with Material Design as one design system you can pick, swap or replace with your own. Where we focus for v5.0 is still open, so tell us what you'd improve on [Discord](https://discord.gg/vuetify) or in [GitHub Discussions](https://github.com/vuetifyjs/vuetify/discussions).

A separate post will look back at 2026 and at the direction of the roadmap.

::: warning

**Help keep Vuetify going.** Open Collective funds are running low, and community support is what lets the team keep shipping. If your team relies on Vuetify, point your organization at [Open Collective](https://opencollective.com/vuetify) or [GitHub Sponsors](https://github.com/sponsors/johnleider).

:::

Thanks to everyone who sent a PR in November: [APX403](https://github.com/APX403), [ardaalkan](https://github.com/ardaalkan), [b84330808](https://github.com/b84330808), [diaeai](https://github.com/diaeai), [educbraga](https://github.com/educbraga), [GebleaAlex](https://github.com/GebleaAlex), [Hashemi-Amir](https://github.com/Hashemi-Amir), [ikushum](https://github.com/ikushum), [ismoil77](https://github.com/ismoil77), [itay-malka](https://github.com/itay-malka), [ItayShalomDev](https://github.com/ItayShalomDev), [juanjcardona13](https://github.com/juanjcardona13), [Kernel-Hunter](https://github.com/Kernel-Hunter), [KrushnXGIT](https://github.com/KrushnXGIT), [lazerg](https://github.com/lazerg), [mattgilbertnet](https://github.com/mattgilbertnet), [morimorimokenpi](https://github.com/morimorimokenpi), [SahinurDEV](https://github.com/SahinurDEV), [SrkianFardin25](https://github.com/SrkianFardin25), [TemRevil](https://github.com/TemRevil), [ValentinYoushkevich](https://github.com/ValentinYoushkevich), [veardk](https://github.com/veardk), [XakimovNosirbek](https://github.com/XakimovNosirbek) and [Xapollon430](https://github.com/Xapollon430) in the framework, and [haigou-web](https://github.com/haigou-web) in the Nuxt module.

See you in the next update!

---

*Stay connected with Vuetify updates through our [GitHub repository](https://github.com/vuetifyjs/vuetify), [Discord community](https://community.vuetifyjs.com), and follow [@vuetifyjs](https://twitter.com/vuetifyjs) for the latest announcements.*
