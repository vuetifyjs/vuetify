---
emphasized: true
meta:
  nav: Password inputs
  title: Password input component
  description: The password input component adds a visibility toggle and an optional strength meter to a text field.
  keywords: password input, password strength, show password, vuetify password input component, vue password component
related:
  - /components/text-fields/
  - /components/otp-input/
  - /components/forms/
features:
  github: /components/VPasswordInput/
  label: 'C: VPasswordInput'
  report: true
---

# Password inputs

The `v-password-input` component is a text field for passwords with a show/hide toggle and an optional strength meter.

<PageFeatures />

::: warning

This feature requires [v4.4.0](/getting-started/release-notes/?version=v4.4.0)

:::

## Usage

<ExamplesUsage name="v-password-input" />

<PromotedEntry />

## API

| Component | Description |
| - | - |
| [v-password-input](/api/v-password-input/) | Primary component |

<ApiInline hide-links />

## Guide

`v-password-input` accepts the same props as [v-text-field](/components/text-fields/), except **type**.

Without **strength**, the input sets `autocomplete="current-password"`. With **strength**, it sets `autocomplete="new-password"`. Pass **autocomplete** to override either value.

The password is masked again when its form is submitted.

### Props

#### Strength

Use **strength** to show a meter and a level label below the field. The label sits in the messages area, so screen readers announce it when the level changes.

The built-in scorer only checks length and character variety, and it has no dictionary. It is a hint for users, not a security check. For real estimates, pass a function that returns a number from `0` to `1`, for example `v => zxcvbn(v).score / 4`.

<ExamplesExample file="v-password-input/prop-strength" />

#### Strength levels

Use **strength-levels** to change the labels, colors or number of levels. The meter shows one segment per level.

<ExamplesExample file="v-password-input/prop-strength-levels" />

#### Masked

Bind **v-model:masked** to control visibility from outside the field. Combine it with **hide-toggle** to replace the built-in button with your own control.

<ExamplesExample file="v-password-input/prop-masked" />

#### Masked icon

Apps disagree on whether the icon shows the current state or the action. By default the open eye means "click to show". Swap **masked-icon** and **unmasked-icon** to use the other convention.

<ExamplesExample file="v-password-input/prop-masked-icon" />

### Misc

#### Requirements checklist

Requirements are easier to follow when they are visible while typing. This example shows them in a menu while the field is focused, and uses the same checks for **strength** and **rules**.

<ExamplesExample file="v-password-input/misc-requirements" />

#### Caps Lock and Num Lock

Use the **messages** prop to warn about Caps Lock or Num Lock.

<ExamplesExample file="v-password-input/misc-lock-keys" />
