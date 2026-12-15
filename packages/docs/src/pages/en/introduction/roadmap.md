---
meta:
  nav: Roadmap
  title: The Vuetify roadmap
  description: The upcoming planned features and new functionality coming to Vuetify. New components, new directives, and much much more!
  keywords: vuetify roadmap, future plans, new vuetify features
related:
  - /introduction/long-term-support/
  - /introduction/enterprise-support/
  - /getting-started/browser-support/
---

# The Vuetify roadmap

Vuetify is always under development. We are constantly working towards improving the existing codebase, adding new features, and expanding the ecosystem with developer tooling that makes building applications even easier.

<PageFeatures />

<PromotedEntry />

## 2026 Roadmap

The following is a list of all planned components for the year 2026.

| Version                                                                 | Planned Release |
|-------------------------------------------------------------------------|-----------------|
| [v4.0 (Revisionist)](https://github.com/vuetifyjs/vuetify/milestone/62) | Q1 2026         |
| [v4.1 (Ascendant)](https://github.com/vuetifyjs/vuetify/milestone/77)   | Q2 2026         |
| [v4.2 (Crusader)](https://github.com/vuetifyjs/vuetify/milestone/90)    | Q3 2026         |
| [v4.3 (Paladin)](https://github.com/vuetifyjs/vuetify/milestone/93)     | Q4 2026         |
| [v4.4 (Arbiter)](https://github.com/vuetifyjs/vuetify/milestone/95)     | Q4 2026         |

### New form components and features

::: info
Vuetify is made for apps people rely on every day. In v5.0, planned for 2027, it will fit any design system, with all components built on [@vuetify/v0](https://0.vuetifyjs.com/) and Material Design as one option you can pick, swap or bring your own. Every component will keep its proven behavior, and styling them to match your brand will be the fun part. Your app will be leaner, load faster, look consistent and let every user reach their goals with ease.

Where we focus our efforts for v5.0 is still open. Tell us what you would improve, or comment on backlog items you want prioritized, on [Discord](https://discord.gg/vuetify) or in [GitHub Discussions](https://github.com/vuetifyjs/vuetify/discussions). If your company relies on Vuetify, [sponsoring the project](/introduction/sponsors-and-backers/) keeps this work sustainable.
:::

<!--
| Name         | Entering Labs | Production Release |
|--------------|---------------|--------------------|
| v-app-search | TBD           | TBD                |
| v-splitter   | TBD           | TBD                |
| v-kanban     | TBD           | TBD                |

<!--
### Other components and features

| Name           | Entering Labs | Production Release |
|----------------|---------------|--------------------|
| something cool | n/a           | Q1 2027            |
-->

## Released

The following are the already released **minor** and **major** version updates. Find more information on the [latest releases](https://github.com/vuetifyjs/vuetify/releases/latest) on GitHub.

### v4.4 (Arbiter)

- **Released:** December 2026
- **Target Release:** Q4 2026
- **Notes:** [v4.4 Release](/getting-started/release-notes/?version=v4.4.0)
- **Overview:**
  - new [v-drag](/directives/drag/) and [v-drop](/directives/drop/) directives
  - new [v-password-input](/components/password-inputs/) and [v-swipe](/components/swipe/) components
  - color props accept functions, gradients and `url()`
  - VDatePicker/VTimePicker - opt-in MD3 sizes and typography
  - VMaskInput - gaps, typing hints, segments and dynamic masks
  - VVirtualScroll - `overscan` prop
  - VList - `segmented` prop
  - VHotkey - `label` and `separator` props
  - TypeScript types overhaul and improved component augmentation/wrapping
  - Introduced 16 new components and directives to the main framework from Labs:
    - [v-mask-input](/components/mask-inputs/)
    - [v-audio](/components/audio-players/)
    - [v-video](/components/videos/)
    - [v-time-input](/components/time-inputs/)
    - [v-month-picker](/components/month-pickers/)
    - [v-date-range-picker](/components/date-range-pickers/)
    - [v-infinite-carousel](/components/infinite-carousels/)
    - [v-command-palette](/components/command-palettes/)
    - [v-navigation-btn](/components/navigation-buttons/)
    - [v-split-btn](/components/split-buttons/)
    - [v-map](/components/maps/)
    - [v-pie](/components/pie-charts/)
    - [v-heatmap](/components/heatmaps/)
    - [v-checkbox-group](/components/checkbox-groups/)
    - [v-loading-indicator](/components/loading-indicators/)
    - [v-touch-hold](/directives/touch-hold/)
- **Milestone Issues:** [Github Issues](https://github.com/vuetifyjs/vuetify/milestone/95)

### v4.3 (Paladin)

- **Released:** October 2026
- **Target Release:** Q4 2026
- **Notes:** [v4.3 Release](/getting-started/release-notes/?version=v4.3.0)
- **Overview:**
  - MD3 alignment for buttons, tabs, sliders and progress indicators
  - VNavigationDrawer - `modal` prop and `v-model:expanded`
  - VAlert - `timeout` with countdown indicator
  - VCheckbox/VRadio/VSwitch - `description` prop and slot
  - mouse wheel navigation for VWindow, VCarousel and VDatePicker
  - new [v-touch-hold](/directives/touch-hold/) directive and [v-time-input](/components/time-inputs/) in Labs
  - Introduced 3 new components to the main framework from Labs:
    - [v-avatar-group](/components/avatar-groups/)
    - [v-highlight](/components/highlights/)
    - [v-progress](/components/progress/)
- **Milestone Issues:** [Github Issues](https://github.com/vuetifyjs/vuetify/milestone/93)

### v4.2 (Crusader)

- **Released:** September 2026
- **Target Release:** Q3 2026
- **Notes:** [v4.2 Release](/getting-started/release-notes/?version=v4.2.0)
- **Overview:**
  - `@vuetify/v0` utilities consumed in core
  - VSelect/VAutocomplete/VCombobox - `open-on-focus`, persistent menu, new events for multi-selection
  - VSlideGroup - `scroll-snap`, `scroll-distance` and `slide` function
  - VProgressLinear - `reveal` prop and transition duration for `model-value` changes
  - VSkeletonLoader - updated `table`, new `types` prop and `chip-group` type
  - promoted [rules](/features/rules/) from Labs
- **Milestone Issues:** [Github Issues](https://github.com/vuetifyjs/vuetify/milestone/90)

### v4.1 (Ascendant)

- **Released:** June 2026
- **Target Release:** Q2 2026
- **Notes:** [v4.1 Release](/getting-started/release-notes/?version=v4.1.0)
- **Overview:**
  - VExpansionPanels - more props for customization
  - VDialog/VCommandPalette - `location` and `origin` to enforce specific viewport placement
  - VNumberInput - support for grouping (typically for thousands separators)
  - VDatePicker - improved range selection, keyboard navigation
  - VDataTable - programmatic control over groups state with `v-model:opened`
  - VSparkline - hover interactivity, markers and tooltips
  - VOtpInputs - grouping fields into segments, a11y and emojis
  - Introduced 7 new components to the main framework from Labs:
    - [v-icon-btn](/components/icon-buttons/)
    - [v-stepper-vertical](/components/vertical-steppers/)
    - [v-pull-to-refresh](/components/pull-to-refresh/)
    - [v-file-upload](/components/file-upload/)
    - [v-date-input](/components/date-inputs/)
    - [v-color-input](/components/color-inputs/)
    - [v-picker](/api/v-picker/)
- **Milestone Issues:** [Github Issues](https://github.com/vuetifyjs/vuetify/milestone/77)

### v4.0 (Revisionist)

- **Released:** February 2026
- **Target Release:** Q1 2026
- **Notes:** [v4.0 Release](/getting-started/release-notes/?version=v4.0.0)
- **Overview:**
  - enables CSS layers and drops all `!important`
  - elevation and typography aligned with MD3
  - overhaul of Grid system and VSnackbarQueue
  - reduced CSS reset - respecting browser defaults
- **Milestone Issues:** [Github Issues](https://github.com/vuetifyjs/vuetify/milestone/62)

### v3.13 (LTS)

- **Released:** July 2026
- **Target Release:** Q3 2026
- **Notes:** [v3.13 Release](/getting-started/release-notes/?version=v3.13.0)
- **Overview:**
  - final v3 minor release — enters [long-term support](/introduction/long-term-support/)
  - VSelect/VAutocomplete/VCombobox - new events for multi-selection
  - VDataTable - mobile header slot and improved a11y for sorting and selection
  - VSkeletonLoader - new `types` prop, `chip-group` type and `table` improvements
  - VBtnGroup - `size` prop to align with standalone buttons
- **Milestone Issues:** [Github Issues](https://github.com/vuetifyjs/vuetify/milestone/92)

### v3.12 (Warden)

- **Released:** February 2026
- **Target Release:** Q1 2026
- **Notes:** [v3.12 Release](/getting-started/release-notes/?version=v3.12.0)
- **Overview:**
  - VSelect/VAutocomplete/VCombobox — new `menu-header` and `menu-footer` slots
  - VDataTable — control over paging strategy with `page-by` prop
  - `mdi-unocss` icon set
- **Milestone Issues:** [Github Issues](https://github.com/vuetifyjs/vuetify/milestone/86)

### v3.11 (Harbinger)

- **Released:** November 2025
- **Target Release:** Q4 2025
- **Notes:** [v3.11 Release](/getting-started/release-notes/?version=v3.11.0)
- **Overview:**
  - Introduced 2 new components to the main framework from Labs:
    - [v-calendar](/components/calendars/)
    - [v-hotkey](/components/hotkeys/)
- **Milestone Issues:** [Github Issues](https://github.com/vuetifyjs/vuetify/milestone/82)

### v3.10 (Argos)

- **Released:** September 2025
- **Target Release:** Q3 2025
- **Notes:** [v3.10 Release](/getting-started/release-notes/?version=v3.10.0)
- **Overview:**
  - Now using `prefers-reduced-motion` to disable animations
  - v2 compatible calendar implementation in Labs
- **Milestone Issues:** [Github Issues](https://github.com/vuetifyjs/vuetify/milestone/80)

### v3.9 (Zealot)

- **Released:** July 2025
- **Target Release:** Q2 2025
- **Notes:** [v3.9 Release](/getting-started/release-notes/?version=v3.9.0)
- **Overview:**
  - New `StringDateAdapter`
  - Automatic system theme and toggle methods
  - Introduced 2 new components to the main framework from Labs:
    - [v-treeview](/components/treeview/)
    - [v-time-picker](/components/time-pickers/)
- **Milestone Issues:** [Github Issues](https://github.com/vuetifyjs/vuetify/milestone/78)

### v3.8 (Andromeda)

- **Released:** March 2025
- **Target Release:** Q4 2024
- **Notes:** [v3.8 Release](/getting-started/release-notes/?version=v3.8.0)
- **Overview:**
  - Improved typescript support
  - Introduced 2 new components to the main framework from Labs:
    - [v-number-input](/components/number-inputs/)
    - [v-snackbar-queue](/components/snackbar-queue/)
- **Milestone Issues:** [Github Issues](https://github.com/vuetifyjs/vuetify/milestone/74)

### v3.7 (Odyssey)

- **Released:** August 2024
- **Target Release:** Q3 2024
- **Notes:** [v3.7 Release](/getting-started/release-notes/?version=v3.7.0)
- **Overview:** Added more validation options and proper submenu support.
- **Milestone Issues:** [Github Issues](https://github.com/vuetifyjs/vuetify/milestone/73)

### v3.6 (Nebula)

- **Released:** April 2024
- **Hero:** [Banner](https://cdn.vuetifyjs.com/docs/images/release-banners/nebula-36.png)
- **Target Release:** Q2 2024
- **Notes:** [v3.6 Release](/getting-started/release-notes/?version=v3.6.0)
- **Overview:** Introduced 5 new components to the main framework from Labs:
  - [v-fab](/components/floating-action-buttons/)
  - [v-empty-state](/components/empty-states/)
  - [v-sparkline](/components/sparklines/)
  - [v-speed-dial](/components/speed-dials/)
  - [v-confirm-edit](/components/confirm-edit/)
  - Multiple bug fixes and improvements.
- **Milestone Issues:** [Github Issues](https://github.com/vuetifyjs/vuetify/milestone/72)

### v3.5 (Polaris)

- **Released:** January 2024
- **Hero:** [Banner](https://cdn.vuetifyjs.com/docs/images/release-banners/polaris-35.png)
- **Target Release:** Q1 2024
- **Notes:** [v3.5 Release](/getting-started/release-notes/?version=v3.5.0)
- **Overview:** A maintenance cycle post v3.4 that will focuses on bug fixes and general improvements.
- **Milestone Issues:** [Github Issues](https://github.com/vuetifyjs/vuetify/milestone/70)

### v3.4 (Blackguard)

- **Released:** November 2023
- **Hero:** [Banner](https://cdn.vuetifyjs.com/docs/images/release-banners/blackguard-34.png)
- **Target Release:** Q3 2023
- **Notes:** [v3.4 Release](/getting-started/release-notes/?version=v3.4.0)
- **Overview:** Introduced 8 updated components to the main framework from Labs:
  - [v-bottom-sheet](/components/bottom-sheets/)
  - [v-data-iterator](/components/data-iterators/)
  - [v-data-table](/components/data-tables/)
  - [v-date-picker](/components/date-pickers/)
  - [v-infinite-scroll](/components/infinite-scroller/)
  - [v-opt-input](/components/otp-input/)
  - [v-skeleton-loader](/components/skeleton-loaders/)
  - [v-stepper](/components/steppers/).
- **Milestone Issues:** [Github Issues](https://github.com/vuetifyjs/vuetify/milestone/61)

### v3.3 (Icarus)

- **Released:** May 2023
- **Target Release:** Q2 2023
- **Notes:** [v3.3 Release](/getting-started/release-notes/?version=v3.3.0)
- **Overview:** A small intermediary minor that will release alongside Vue v3.3 and include a few small features.
- **Milestone Issues:** [Github Issues](https://github.com/vuetifyjs/vuetify/milestone/67)

### v3.2 (Orion)

- **Released:** April 2023
- **Target Release:** Q2 2023
- **Notes:** [v3.2 Release](/getting-started/release-notes/?version=v3.2.0)
- **Overview:** New and ported components from v2. Exposed defaults system for public use, allowing you to hook into the global default configuration with your components. More information in the [release notes](/getting-started/release-notes/?version=v3.2.0)
- **Milestone Issues:** [Github Issues](https://github.com/vuetifyjs/vuetify/milestone/53)

### v3.1 (Valkyrie)

- **Released:** January 2023
- **Target Release:** Q1 2023
- **Notes:** [v3.1 Release](/getting-started/release-notes/?version=v3.1.0)
- **Overview:** First post v3 release that will focus on porting remaining missing v2 components and general bug fixing.
- **Milestone Issues:** [Github Issues](https://github.com/vuetifyjs/vuetify/milestone/56)

### Vuetify Labs { id="labs" }

- **Released:** January 2023
- **Target Release:** Q4 2022
- **Overview:** Labs is a new package that includes large components from Vuetify 2 in a pre-production state. More information is located on the [Labs introduction](/labs/introduction/) page.

### v3.0 (Titan)

- **Released:** October 2022
- **Notes:** [v3.0 Release](/getting-started/release-notes/?version=v3.0.0)
- **Overview:**
  - Rebuilt for Vue 3 using the new [composition api](https://vuejs.org/guide/extras/composition-api-faq)
  - Global properties that allow you to make large overarching changes to your app
  - Improved SASS variable customization and extensibility with [Built-In Modules](https://sass-lang.com/documentation/modules)
  - New [Vue CLI presets](https://github.com/vuetifyjs/vue-cli-plugins) for generating pre-built starting projects
  - First party [Vite](https://vite.dev/) support for lightning fast development
  - Greatly improved TypeScript support
  - Better framework coverage with E2E testing using Cypress

----

## Contributing

If you'd like to help contribute to Vuetify, head to our [Contribution guide](/getting-started/contributing/) for more information on how to get started.

## Archived

The following releases are old and unsupported **minor** and **major** versions:

### v2.7 (Nirvana)

- **Released:** July 2023
- **Target Release:** Q2 2023
- **Notes:** [v2.7 Release](/getting-started/release-notes/?version=v2.7.0)
- **LTS Support until:** January 2025
- **Milestone Issues:** [Github Issues](https://github.com/vuetifyjs/vuetify/milestone/59)

### v2.6 (Horizon)

- **Released**: November 2021
- **Notes**: [v2.6 Release](/getting-started/release-notes/?version=v2.6.0)
- **Overview**:
  New [v-otp-input](/components/otp-input/) component, calendar event and scrolling improvements, minor features for other components.

### v2.5 (Avalon)

- **Released:** May 2021
- **Notes:** [v2.5 Release](/getting-started/release-notes/?version=v2.5.0)
- **Overview:**
  The v2.5 release adds a multitude of new functionality to [v-data-table](/components/data-tables/) and [v-text-field](/components/text-fields/), as well as bug fixes for the [click-outside](/directives/click-outside/) directive, [v-carousel](/components/carousels/) component, and more.
- **Objectives:**
  - Expand functionality of `v-data-table`
  - Quality of life improvements
  - General bug fixes

### v2.4 (Endurance)

- **Released:** December 2020
- **Notes:** [v2.4 Release](/getting-started/release-notes/?version=v2.4.0)
- **Overview:**
  The v2.4 release provides bug fixes, features and quality of life changes for Vuetify as we prepare for v3 Alpha. This release contains some new features that we are building into Vuetify 3 right now such as new slots for `v-carousel` and support for globally defined icon components.
- **Objectives:**
  - Add **plain** property for `v-btn`
  - Add new locales
    - Azerbaijani
    - Central Kurdish
  - Add typography css classes `text-pre` and `text-pre-wrap`
  - Add new slots for `v-carousel`
  - Support for a globally defined icon components
  - Improved accessibility in the `v-menu` component

### v2.3 (Liberator)

- **Released:** June 2020
- **Notes:** [v2.3 Release](/getting-started/release-notes/?version=v2.3.0)
- **Overview:**
  The v2.3 release was dropped earlier in the year to focus on v3 development but was revived when COVID-19 showed up. This release is packed full of quality of life changes, new features such as the `v-virtual-scroll` component, responsive typography css classes.
- **Objectives:**
  - Add new css helper classes for `text-decoration`, `border-radius`, `typography`, and more.
  - Add new `v-virtual-scroll` component
  - Improve *Date Pickers, Data Tables, and Calendars*
  - Harden framework in preparation for **LTS version**

### v2.2 (Tigris)

- **Released:** January 2020
- **Notes:** [v2.2 Release](/getting-started/release-notes/?version=v2.2.0)
- **Overview:**
  The introduction of Vuetify Presets. Will include the entire Material Design Studies collection and be *user customizable*. Will streamline the process for altering the default styles for the framework. Thousands of SASS variables will be added and a lookup tree for finding those variables will put into the documentation. For more information on Google's studies, please [navigate here](https://m2.material.io/design/material-studies/about-our-material-studies.html).
- **Objectives:**
  - Add *thousands* of new SASS variables
  - Create a new Vuetify Service for bootstrapping pre-configured framework options; **Preset**
  - Create presets for the official [Material Design Studies](https://m2.material.io/design/material-studies/about-our-material-studies.html)
  - Add new features and improve code styling of `v-badge`
  - Add new features and improve code styling of `v-expansion-panels`
  - new `v-theme-provider` component

### v2.1 (Vanguard)

- **Released:** October 2019
- **Notes:** [v2.1 Release](/getting-started/release-notes/?version=v2.1.0)
- **Overview:**
  A maintenance cycle to work on bugs from the v2.0 release. This includes performance issues, incorrect or missing a11y, RTL, regressions and general fixes. This will allow the team to catch up on the backlog of tasks that have accumulated over the 8 month development cycle of the previous release.
- **Objectives:**
  - Add new components
    - `v-lazy`
    - `v-skeleton-loader`
  - Add new directives
    - `v-intersect`
    - `v-mutate`
  - Add lazy loading support for `v-img`

### v2.0 (Arcadia)

- **Released:** July 2019
- **Notes:** [v2.0 Release](/getting-started/release-notes/?version=v2.0.0)
- **Overview:**
  A complete rebuild of the framework core. Improving the layout and theme systems, platform integration, accessibility, RTL and performance. Update all components to the [Material Design 2](https://material.io/design/) specification. Add additional functionality to multiple existing components and setup v1.5 for [Long-term Support](/introduction/long-term-support).
- **Objectives:**
  - Add new components
    - `v-app-bar`
    - `v-banner`
    - `v-chip-group`
    - `v-color-picker`
    - `v-file-input`
    - `v-list-item-group`
    - `v-overlay`
    - `v-simple-table`
    - `v-slide-group`
  - Complete update to Material Design 2
  - Convert from Javascript to Typescript
  - Convert from Stylus to Sass
  - Convert from avoriaz to vue-test-utils

### v1.5

- **Released:** February 2019
- **Support until:** August 1st, 2020
- **Notes:** [v1.5 Release](/getting-started/release-notes/?version=v1.5.0)
- **Overview:**
  Added new component, `v-calendar`. Improved functionality of `v-sparkline` with new **bar** and **fill** properties. Improved `v-treeview` and prepared for LTS. Navigate to the [Long-term Support Page](/introduction/long-term-support) for more information on LTS.

::: error
  v1.5 reached end of life on **July 31st, 2020** and is no longer actively maintained. It is recommended to update to the latest stable version of Vuetify using our [Upgrade guide](/getting-started/upgrade-guide/).
:::

### v1.4

- **Released:** December 2018
- **Notes:** [v1.4 Release](/getting-started/release-notes/?version=v1.4.0)
- **Overview:**
  Added new components `v-sparkline` and abstracted `v-toolbar`'s functionality into multiple components for easier maintainability and testing. Rebuilt the entire documentation to make it easier for contributors and maintenance from the team.

----

### v1.3

- **Released:** December 2018
- **Notes:** [v1.3 Release](/getting-started/release-notes/?version=v1.3.0)
- **Overview:**
  Added new components, `v-treeview`, `v-timeline` and `v-item-group`. Unified the interfaces used in `v-tabs` and `v-carousel`. Improved the **vuetify-loader** to support effortless application tree-shaking of Vuetify components.

----

### v1.2

- **Released:** October 2018
- **Notes:** [v1.2 Release](/getting-started/release-notes/?version=v1.2.0)
- **Overview:**
  Added new components, `v-img`, `v-rating` and `v-hover`. Improved theme propagation system and expanded the functionality of the colors used with components such as HEX and RGBA. Also added numerous new locales.

----

### v1.1

- **Released:** July 2018
- **Notes:** [v1.1 Release](/getting-started/release-notes/?version=v1.1.0)
- **Overview:**
  A complete rebuild of all form functionality including all inputs and selection controls. Abstracted features from components like `v-select` into new implementations, `v-autocomplete`, `v-combobox` for more scoped functionality and easier testing. This release also marked the first official support of **RTL** languages.

----

### v1.0

- **Released:** February 2018
- **Notes:** [v1.0 Release](/getting-started/release-notes/?version=v1.0.0)
- **Overview:**
  The official v1.0 release party. After 18 months and Kael's sanity, we rolled into our first **MAJOR** release. This included a multitude of brand new components, features and functionality.

----

### Alpha release

- **Released:** December 2016
- **Overview:**
  Vuetify is officially announced to the public. The framework initially shipped with 40 components and came in at a whopping 46kb.
