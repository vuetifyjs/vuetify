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

Without **strength-meter**, the input sets `autocomplete="current-password"`. With **strength-meter**, it sets `autocomplete="new-password"`. Pass **autocomplete** to override either value. Use `autocomplete="suppress"` for secrets that are not the user's login, such as API keys, to also ask password managers to ignore the field.

The password is masked again when its form is submitted, and when the page is restored from the back/forward cache.

### Props

#### Strength meter

Use **strength-meter** to show a meter below the field. The meter is hidden from screen readers. Requirements belong in **hint** or **rules**, where they are announced.

The built-in scorer only checks length and character variety, and it has no dictionary. It is a hint for users, not a security check. For real estimates, pass a function that returns a number from `0` to `1`, for example `v => zxcvbn.check(v).score / 4` with [zxcvbn-ts](https://zxcvbn-ts.github.io/zxcvbn/). Its dictionaries are large, so load them lazily.

<ExamplesExample file="v-password-input/prop-strength-meter" />

#### Strength levels

Use **strength-levels** to change the colors or number of levels, or to add visible labels. The meter shows one segment per level.

<ExamplesExample file="v-password-input/prop-strength-levels" />

#### Masked

Bind **v-model:masked** to control visibility from outside the field. Combine it with **hide-toggle** to replace the built-in button with your own control.

<ExamplesExample file="v-password-input/prop-masked" />

#### Masked icon

Apps disagree on whether the icon shows the current state or the action. By default the open eye means "click to show". Swap **masked-icon** and **unmasked-icon** to use the other convention.

<ExamplesExample file="v-password-input/prop-masked-icon" />

### Slots

#### Strength meter

Use the **strength-meter** slot to replace the meter. It receives the `score` from `0` to `1` and the current `level`.

<ExamplesExample file="v-password-input/slot-strength-meter" />

### Misc

#### Requirements checklist

This example lists the requirements in a menu while the field is focused and not empty. An empty field leaves room for the password manager's suggestions. The same checks drive **rules**.

<ExamplesExample file="v-password-input/misc-requirements" />

#### Caps Lock and Num Lock

Use the **messages** prop to warn about Caps Lock or Num Lock.

<ExamplesExample file="v-password-input/misc-lock-keys" />
