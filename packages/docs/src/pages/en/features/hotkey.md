---
meta:
  nav: Hotkeys
  title: Hotkeys
  description: Handle keyboard shortcuts within your application using the useHotkey composable
  keywords: hotkeys, keyboard shortcuts, composable, useHotkey, key bindings
related:
  - /components/hotkeys/
  - /features/accessibility/
  - /features/global-configuration/
features:
  github: /composables/hotkey
  label: 'E: hotkey'
  report: true
---

# Hotkeys

The `useHotkey` composable calls a function when the user presses a key combination.

<PageFeatures />

<PromotedEntry />

## Quick start

```html { resource="path/to/Component.vue"}
<script setup>
  import { useHotkey } from 'vuetify'

  useHotkey('ctrl+s', () => {
    console.log('Save action')
  })
</script>
```

## Usage

The listener is attached to `window` and removed when the component unmounts.

<ExamplesUsage name="hotkey" />

## API

| Composable | Description |
| - | - |
| [useHotkey](/api/use-hotkey/) | The useHotkey composable |

## Guide

### Basic hotkeys

<ExamplesExample file="hotkey/basic" />

### Key sequences

Separate steps with a dash. The user has one second to press each next step, see **sequenceTimeout** below.

<ExamplesExample file="hotkey/sequences" />

### Platform awareness

`cmd` and `meta` match <v-kbd>⌘</v-kbd> on Mac and <v-kbd>Ctrl</v-kbd> elsewhere. Use them for shortcuts that should follow platform conventions, and `ctrl` when you mean the Control key on every platform.

<ExamplesExample file="hotkey/platform" />

### Reactive hotkeys

Pass a ref or a getter to change the combination at runtime. An empty value removes the listener.

<ExamplesExample file="hotkey/reactive" />

### Options

The third argument takes options. Each of them also accepts a ref.

| Option | Default | Description |
| - | - | - |
| **event** | `'keydown'` | With `'keydown'`, holding the keys calls the function repeatedly. `'keyup'` calls it once, on release |
| **inputs** | `false` | Hotkeys are ignored while a text field, textarea, select or contenteditable element has focus. Checkboxes, radios, sliders and button inputs only block the keys they act on, such as <v-kbd>Space</v-kbd>, <v-kbd>Enter</v-kbd> and the arrows. Set to `true` for shortcuts such as <v-kbd>Ctrl</v-kbd>+<v-kbd>S</v-kbd> that should work while typing |
| **preventDefault** | `true` | Set to `false` to keep the browser's own action for the same keys |
| **sequenceTimeout** | `1000` | Milliseconds allowed between the steps of a sequence |

<ExamplesExample file="hotkey/options" />

## Key combination syntax

- `+` or `_` combines keys: `ctrl+s`, `ctrl_s`
- `/` separates alternatives: `ctrl+k/ctrl+f`, `up/down`
- `-` separates the steps of a sequence: `ctrl+k-p` is <v-kbd>Ctrl</v-kbd>+<v-kbd>K</v-kbd>, then <v-kbd>P</v-kbd>
- Alternatives bind tighter than sequences: `ctrl+k/ctrl+f-p` is <v-kbd>Ctrl</v-kbd>+<v-kbd>K</v-kbd> or <v-kbd>Ctrl</v-kbd>+<v-kbd>F</v-kbd>, then <v-kbd>P</v-kbd>
- Keys are case-insensitive

Modifiers are `ctrl`, `shift`, `alt` and `cmd` / `meta`. Any other key is matched by its [KeyboardEvent.key](https://developer.mozilla.org/en-US/docs/Web/API/UI_Events/Keyboard_event_key_values) value, such as `enter`, `arrowup` or `f1`.

Aliases cover keys that are long to type or collide with the syntax:

### Special keys

- <v-kbd>enter</v-kbd>, <v-kbd>escape</v-kbd>, <v-kbd>tab</v-kbd>, <v-kbd>space</v-kbd>, <v-kbd>backspace</v-kbd>, <v-kbd>delete</v-kbd>
- <v-kbd>arrowup</v-kbd>, <v-kbd>arrowdown</v-kbd>, <v-kbd>arrowleft</v-kbd>, <v-kbd>arrowright</v-kbd>
- <v-kbd>home</v-kbd>, <v-kbd>end</v-kbd>, <v-kbd>pageup</v-kbd>, <v-kbd>pagedown</v-kbd>
- <v-kbd>f1</v-kbd> through <v-kbd>f12</v-kbd>
- <v-kbd>plus</v-kbd>, <v-kbd>slash</v-kbd>, <v-kbd>underscore</v-kbd>, and <v-kbd>minus</v-kbd>/<v-kbd>hyphen</v-kbd> for literal <v-kbd>+</v-kbd>, <v-kbd>/</v-kbd>, <v-kbd>_</v-kbd>, and <v-kbd>-</v-kbd>

### Syntax rules

- Parsing is performed left to right, so `ctrl+s-a` will produce "`ctrl+s` and then `a`"
- Use `+` or `_` to combine modifiers with keys: `ctrl+s`, `ctrl_s`
- Use `/` to separate alternative keys or combinations: `ctrl+k/ctrl+f`, `up/down`
- Use `-` to create sequences: `ctrl+k-p` (Ctrl+K, then P) `ctrl+k/ctrl+f-p` (Ctrl+K or Ctrl+F, then P)
- Keys are case-insensitive: `Ctrl+S` equals `ctrl+s`
- Keys match the character the key types. When that character can't name a shortcut, the key's US QWERTY position is used instead: `ctrl+k` works on a Russian layout, `alt+k` with macOS Option, `ctrl+1` on AZERTY, and `shift+1` where Shift+1 types `!`

- Put a [key code](https://developer.mozilla.org/en-US/docs/Web/API/UI_Events/Keyboard_event_code_values) in brackets to match a key's position on any layout: `ctrl+[KeyS]`, `shift+[Equal]`. Use it for position-based controls such as WASD movement, or for hotkeys users record

Check out [all possible keycodes](https://developer.mozilla.org/en-US/docs/Web/API/KeyboardEvent/code/code_values).

## Recording hotkeys

`useHotkeyRecorder` turns key presses in a focused element into a hotkey string. Bind its `onKeydown` and `onKeyup` handlers to the element and call `start`. While recording, `Enter` commits, `Escape` cancels, and `Backspace` removes the last step. Recorded keys don't trigger other hotkeys.

```js
const recorder = useHotkeyRecorder({
  recordBy: 'code', // ctrl+[KeyS]; 'key' records the typed character instead
  onRecord: keys => settings.saveHotkey = keys,
})
```

```html
<v-text-field
  :model-value="settings.saveHotkey"
  readonly
  @focus="recorder.start"
  @keydown="recorder.onKeydown"
  @keyup="recorder.onKeyup"
></v-text-field>
```

Set `maxSteps` above one to record sequences. A chord past the limit starts over, and `idleTimeout` commits after a pause. Some shortcuts, such as `Ctrl+W` and `Ctrl+T`, are kept by the browser and never reach the page.

## Manual cleanup

`useHotkey` returns a function that removes the listener. Call it when you register a hotkey outside of a component's setup, or need to remove it before unmount.

```js
const cleanup = useHotkey('ctrl+s', save)

cleanup()
```

## Key binding conflicts

The operating system handles some shortcuts, such as <v-kbd>Alt</v-kbd>+<v-kbd>Tab</v-kbd>, before the page sees them. Browsers also keep a few for themselves, such as <v-kbd>Ctrl</v-kbd>+<v-kbd>T</v-kbd> and <v-kbd>Ctrl</v-kbd>+<v-kbd>W</v-kbd>, and **preventDefault** cannot override them. Test your shortcuts in the browsers and operating systems you target.
