---
meta:
  nav: Upgrade guide
  title: Upgrade guide
  description: Detailed instructions on how to upgrade Vuetify from v4 to v5
  keywords: migration, upgrade, releases, upgrading vuetify, v5
related:
  - /introduction/roadmap/
  - /introduction/long-term-support/
  - /introduction/enterprise-support/
---

# Upgrade Guide

This page contains a detailed list of breaking changes and the steps required to upgrade your application from Vuetify 4 to Vuetify 5.

<PageFeatures />

## Components

### VSelect/VCombobox/VAutocomplete

When **items** are strings, numbers or `null`, **item-title** is a function and **return-object** is off, the model now contains the original item and not the formatted title. A `null` model now selects the `null` item, except in VCombobox, where `null` means empty. To keep the old behavior, pass the same function to **item-value**:

```diff
  <VSelect
    :items="[1, 2, 3]"
    :item-title="n => `Level ${n}`"
+   :item-value="n => `Level ${n}`"
  />
```
