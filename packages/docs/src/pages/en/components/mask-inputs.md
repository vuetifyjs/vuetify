---
emphasized: true
meta:
  nav: Mask inputs
  title: Mask input component
  description: The mask input component is a input component for masking input values.
  keywords: mask, vuetify mask input, vue mask input
features:
  label: 'C: VMaskInput'
  report: true
  github: /components/VMaskInput/
---

# Mask Inputs

The `v-mask-input` component allows you to enforce a format on user input according to specific patterns. This is particularly useful for fields like phone numbers, credit cards, dates, and other formatted data.

<PageFeatures />

::: warning

This feature was introduced in [v3.9.0](/getting-started/release-notes/?version=v3.9.0). Released from labs in [v4.4.0](/getting-started/release-notes/?version=v4.4.0).<br>Versions until **v4.3.6** may require import from `vuetify/labs/VMaskInput` (labs).

:::

## Usage

At its core, the `v-mask-input` is a wrapper around [v-text-field](/components/text-fields).

<ExamplesUsage name="v-mask-input" />

## API

| Component | Description |
| - | - |
| [v-mask-input](/api/v-mask-input/) | Primary Component |
| [useMask](/api/use-mask/) | Masking composable |

<ApiInline hide-links />

### Guide

A mask string is made of tokens and literal characters. Each token takes one character of the kind listed below. Literals are filled in as the user types.

### Available Tokens

| Token | Description |
|-------|-------------|
| # | Digit (0-9) |
| A | Latin letter (A-Z), converted to uppercase |
| a | Latin letter (a-z), converted to lowercase |
| N | Digit or Latin letter, converted to uppercase |
| n | Digit or Latin letter, converted to lowercase |
| X | Any special symbol (-!$%^&*()+ &#124;~=`{}[]:";'<>?,./\) or space |

Put `\` before a token character to show it as a literal, e.g. `\#`.

Tokens check one character at a time, so `##/##` can't reject `33/33`. Use [segments](#segments) for numbers with a range, and [date inputs](/components/date-inputs/) or [time inputs](/components/time-inputs/) for dates and times.

### Gaps

Removing characters from the middle leaves gaps marked with `_` instead of shifting the rest. The model keeps them, so `_2/26` unmasks to `_226` and rules see an incomplete value. Tokens never match `_`.

A field with an incomplete value is invalid. It follows `validate-on` like any rule, but shows no message, so add a rule when users need one.

### Segments

Pass an array to build the mask from parts of varying length. Strings are separators and objects are segments.

<ExamplesExample file="v-mask-input/misc-ip-address" />

| Option | Description |
|--------|-------------|
| size | Most characters the segment takes |
| min, max | Range of the value. A larger digit is capped to `max` |
| max as a function | Gets the digits of the other segments by `key`, e.g. to limit the day by the month |
| pad | Fills a finished segment with leading zeros. Defaults to `true` |
| key | Name the other segments' `max` functions read |
| pattern | Characters the segment takes instead of digits. `min`, `max` and `pad` apply only without it |
| convert | Rewrites an accepted character, e.g. to upper case |

A segment ends when it is full, when no further digit fits under `max`, or when its separator is typed. In an IP address `3` stays open while `30` ends the segment. Each separator is one character, and the model always holds the text with separators.

### useMask composable

```js
import { useMask } from 'vuetify'

const mask = useMask({ mask: '####-####' })

mask.mask('12345678') // 1234-5678
mask.unmask('1234-5678') // 12345678
mask.isValid('abc') // false
mask.isValid('1234') // true
mask.isComplete('1234') // false
mask.isComplete('1234-5678') // true
```

### Examples

#### Phone number

Write the country code into the mask. Typed or pasted `+51` is then skipped, and the model holds only the local digits. Without it, a pasted `+51 912 345 678` puts `51` into the number.

Bind `mask` to the selected country. The example clears the number on change, because digits typed for one country rarely fit another.

<ExamplesExample file="v-mask-input/misc-phone-country" />

#### Mask picked by value

Pass a function to choose the mask from what is typed. It receives the value without separators. Here the field switches from the 11-digit CPF to the 14-digit CNPJ format.

<ExamplesExample file="v-mask-input/misc-mask-function" />

#### Date and time

Combine segments with pickers in `append-inner` to edit a date and time in a fixed format. Picking a date in an empty field opens the time picker next. A pasted time like `2:30 PM` is converted to the field's format before it reaches the mask.

<ExamplesExample file="v-mask-input/misc-date-time" />

#### Custom tokens

Define your own tokens when the built-in ones don't fit. Here `H` accepts a single hex digit.

<ExamplesExample file="v-mask-input/custom-token" />

#### Credit card form

<ExamplesExample file="v-mask-input/credit-card-form" />

#### Bank account number

Some banks ask to retype the first digits of a pasted account number, a guard against malware that swaps the copied number. This example blanks them through the model and validates the Polish account number (NRB) checksum. Paste `61 1090 1014 0000 0712 1981 2874` to try it.

<ExamplesExample file="v-mask-input/misc-bank-account" />
