import { VOtpInput } from '../VOtpInput'
import { VOtpField } from '../VOtpField'
import { VOtpGroup } from '../VOtpGroup'
import { VOtpSeparator } from '../VOtpSeparator'

// Utilities
import { commands, render, screen, showcase, userEvent, waitAnimationFrame } from '@test'
import { nextTick, ref } from 'vue'

const stories = {
  'Default OTP input': <VOtpInput />,
  'With custom length': <VOtpInput length={ 4 } />,
  'With divider': <VOtpInput divider="-" />,
  'Password type': <VOtpInput type="password" />,
  Disabled: <VOtpInput disabled />,
  Loading: <VOtpInput loading />,
  'Error state': <VOtpInput error />,
  'With placeholder': <VOtpInput placeholder="0" />,
  'With focus all': <VOtpInput focusAll />,
  Merged: <VOtpInput merged />,
  'Merged with divider': (
    <VOtpInput>
      {{
        fields: () => (
          <>
            <VOtpGroup merged>
              <VOtpField index={ 0 } />
              <VOtpField index={ 1 } />
            </VOtpGroup>
            <VOtpSeparator>-</VOtpSeparator>
            <VOtpGroup merged>
              <VOtpField index={ 2 } />
              <VOtpField index={ 3 } />
              <VOtpField index={ 4 } />
              <VOtpField index={ 5 } />
            </VOtpGroup>
          </>
        ),
      }}
    </VOtpInput>
  ),
}

describe('VOtpInput', () => {
  function getInput () {
    return screen.getByCSS('.v-otp-input__input') as HTMLInputElement
  }

  function getSlots () {
    return screen.getAllByCSS('.v-otp-input__content .v-field')
  }

  function getActiveSlotIndex () {
    return getSlots().findIndex(f => f.classList.contains('v-field--focused'))
  }

  async function focusInput () {
    await userEvent.click(getSlots()[0])
  }

  async function clickSlot (input: HTMLInputElement, index: number) {
    if (document.activeElement !== input) {
      await focusInput()
    }
    const clampedIndex = Math.min(index, input.value.length)
    const end = Math.min(clampedIndex + 1, input.value.length)
    input.setSelectionRange(clampedIndex, end)
    input.dispatchEvent(new Event('selectionchange'))
    await waitAnimationFrame()
  }

  it('enters value and moves to next input', async () => {
    render(() => (<VOtpInput />))

    await focusInput()
    await userEvent.keyboard('1')
    expect(getActiveSlotIndex()).toBe(1)

    await userEvent.keyboard('2')
    expect(getActiveSlotIndex()).toBe(2)

    await userEvent.keyboard('3')
    expect(getActiveSlotIndex()).toBe(3)

    await userEvent.keyboard('4')
    expect(getActiveSlotIndex()).toBe(4)

    await userEvent.keyboard('5')
    expect(getActiveSlotIndex()).toBe(5)

    await userEvent.keyboard('6')
    expect(getActiveSlotIndex()).toBe(5)
  })

  it('enters value and moves to next input when focused index is not next', async () => {
    render(() => (<VOtpInput />))
    const input = getInput()

    await focusInput()
    await userEvent.keyboard('1')
    expect(getActiveSlotIndex()).toBe(1)

    await clickSlot(input, 1)
    await userEvent.keyboard('2')
    expect(getActiveSlotIndex()).toBe(2)
  })

  it('removes value and stays on current input when using delete', async () => {
    render(() => (<VOtpInput />))
    const input = getInput()

    await focusInput()
    await userEvent.keyboard('1234')
    expect(getActiveSlotIndex()).toBe(4)

    await userEvent.keyboard('{ArrowLeft}{ArrowLeft}')
    expect(getActiveSlotIndex()).toBe(2)
    expect(input.value[2]).toBe('3')

    await userEvent.keyboard('{Delete}')
    expect(input.value[2]).toBe('4')
    expect(getActiveSlotIndex()).toBe(2)
  })

  it('navigates using arrows it in rtl', async () => {
    render(() => (<VOtpInput length={ 6 } />), null, {
      locale: { rtl: { en: true } },
    })

    await focusInput()
    await userEvent.keyboard('1234')
    expect(getActiveSlotIndex()).toBe(4)

    for (const expected of [3, 2, 1, 0]) {
      await userEvent.keyboard('{ArrowRight}')
      expect(getActiveSlotIndex()).toBe(expected)
    }

    await userEvent.keyboard('{ArrowRight}') // overshoot, no-op
    expect(getActiveSlotIndex()).toBe(0)

    for (const expected of [1, 2]) {
      await userEvent.keyboard('{ArrowLeft}')
      expect(getActiveSlotIndex()).toBe(expected)
    }

    await userEvent.keyboard('{Delete}')
    expect(getInput().value).toBe('124')
    expect(getActiveSlotIndex()).toBe(2)
  })

  it('navigates using arrows it in ltr', async () => {
    render(() => (<VOtpInput length={ 6 } />))

    await focusInput()
    await userEvent.keyboard('1234')
    expect(getActiveSlotIndex()).toBe(4)

    for (const expected of [3, 2, 1, 0]) {
      await userEvent.keyboard('{ArrowLeft}')
      expect(getActiveSlotIndex()).toBe(expected)
    }

    await userEvent.keyboard('{ArrowLeft}') // overshoot, no-op
    expect(getActiveSlotIndex()).toBe(0)

    for (const expected of [1, 2]) {
      await userEvent.keyboard('{ArrowRight}')
      expect(getActiveSlotIndex()).toBe(expected)
    }

    await userEvent.keyboard('{Delete}')
    expect(getInput().value).toBe('124')
    expect(getActiveSlotIndex()).toBe(2)
  })

  it('removes value and goes back when using backspace', async () => {
    render(() => (<VOtpInput />))
    const input = getInput()

    await focusInput()
    await userEvent.keyboard('1234')
    expect(getActiveSlotIndex()).toBe(4)

    await userEvent.keyboard('{Backspace}')
    expect(getActiveSlotIndex()).toBe(3)
    expect(input.value[3] ?? '').toBe('')

    await userEvent.keyboard('{Backspace}')
    expect(getActiveSlotIndex()).toBe(2)
    expect(input.value[2] ?? '').toBe('')
  })

  it('removes value and stays on current input when using backspace on last filled field', async () => {
    render(() => (<VOtpInput />))
    const input = getInput()

    await focusInput()
    await userEvent.keyboard('12345')
    await clickSlot(input, 4)

    expect(getActiveSlotIndex()).toBe(4)
    expect(input.value[4]).toBe('5')

    await userEvent.keyboard('{Backspace}')
    expect(getActiveSlotIndex()).toBe(4)
    expect(input.value[4] ?? '').toBe('')
  })

  it('shifts values left and goes back when using backspace on a non-last filled field', async () => {
    render(() => (<VOtpInput />))
    const input = getInput()

    await focusInput()
    await userEvent.keyboard('12345')
    await clickSlot(input, 2)

    expect(getActiveSlotIndex()).toBe(2)
    expect(input.value[2]).toBe('3')

    await userEvent.keyboard('{Backspace}')
    expect(getActiveSlotIndex()).toBe(1)
    expect(input.value[2]).toBe('4')
    expect(input.value[3]).toBe('5')
    expect(input.value[4] ?? '').toBe('')
  })

  it('shifts values left when using backspace on the first field', async () => {
    render(() => (<VOtpInput />))
    const input = getInput()

    await focusInput()
    await userEvent.keyboard('12345')
    await clickSlot(input, 0)

    expect(getActiveSlotIndex()).toBe(0)
    expect(input.value[0]).toBe('1')

    await userEvent.keyboard('{Backspace}')
    expect(getActiveSlotIndex()).toBe(0)
    expect(input.value[0]).toBe('2')
    expect(input.value[1]).toBe('3')
    expect(input.value[4] ?? '').toBe('')
  })

  it.each(['deleteWordBackward', 'deleteSoftLineBackward', 'deleteHardLineBackward'])(
    'clears all preceding characters on %s',
    async inputType => {
      render(() => (<VOtpInput />))
      const input = getInput()

      await focusInput()
      await userEvent.keyboard('1234')
      expect(getActiveSlotIndex()).toBe(4)

      input.dispatchEvent(new InputEvent('beforeinput', { inputType, cancelable: true, bubbles: true }))
      await waitAnimationFrame()
      expect(input.value).toBe('')
      expect(getActiveSlotIndex()).toBe(0)
    }
  )

  it.each(['deleteWordForward', 'deleteSoftLineForward', 'deleteHardLineForward'])(
    'clears all following characters on %s',
    async inputType => {
      render(() => (<VOtpInput />))
      const input = getInput()

      await focusInput()
      await userEvent.keyboard('1234')
      await userEvent.keyboard('{ArrowLeft}{ArrowLeft}')
      expect(getActiveSlotIndex()).toBe(2)

      input.dispatchEvent(new InputEvent('beforeinput', { inputType, cancelable: true, bubbles: true }))
      await waitAnimationFrame()
      expect(input.value).toBe('12')
      expect(getActiveSlotIndex()).toBe(2)
    }
  )

  it('emits finish event when all inputs are filled', async () => {
    const onFinish = vi.fn()
    render(() => (<VOtpInput onFinish={ onFinish } />))

    await focusInput()
    await userEvent.keyboard('123456')

    expect(onFinish).toHaveBeenCalledWith('123456')
  })

  it('respects custom length prop', async () => {
    render(() => (<VOtpInput length={ 4 } />))
    const vfields = screen.getAllByCSS('.v-otp-input__content .v-field')
    expect(vfields).toHaveLength(4)
  })

  it('handles model value updates', async () => {
    const modelValue = ref('')
    render(() => (
      <VOtpInput
        modelValue={ modelValue.value }
        onUpdate:modelValue={ val => { modelValue.value = val } }
      />
    ))

    await focusInput()
    await userEvent.keyboard('123')

    expect(modelValue.value).toBe('123')
  })

  it('handles paste event', async () => {
    render(() => (<VOtpInput />))
    const input = getInput()
    await focusInput()
    const lock = await commands.getLock()
    await navigator.clipboard.writeText('123456')
    await userEvent.paste()
    await commands.releaseLock(lock)

    expect(input.value).toBe('123456')
    expect(getActiveSlotIndex()).toBe(5)
  })

  it('trim paste event content', async () => {
    render(() => (<VOtpInput />))
    const input = getInput()
    await focusInput()
    const lock = await commands.getLock()
    await navigator.clipboard.writeText('  123456     ')
    await userEvent.paste()
    await commands.releaseLock(lock)

    expect(input.value).toBe('123456')
    expect(getActiveSlotIndex()).toBe(5)
  })

  it('inserts paste content at current slot position', async () => {
    render(() => (<VOtpInput />))
    const input = getInput()

    await focusInput()
    await userEvent.keyboard('1234')
    await clickSlot(input, 1)
    expect(getActiveSlotIndex()).toBe(1)

    const lock = await commands.getLock()
    await navigator.clipboard.writeText('9B*  8')
    await userEvent.paste()
    await commands.releaseLock(lock)

    expect(input.value).toBe('19834')
    expect(getActiveSlotIndex()).toBe(3)
  })

  function getSlotChar (index: number) {
    return getSlots()[index].querySelector('.v-otp-input__field')?.textContent ?? ''
  }

  it('renders a single emoji in one slot, not as two surrogate halves', async () => {
    render(() => (<VOtpInput type="text" />))
    const input = getInput()
    await focusInput()
    const lock = await commands.getLock()
    await navigator.clipboard.writeText('😀')
    await userEvent.paste()
    await commands.releaseLock(lock)

    expect(input.value).toBe('😀')
    expect(getSlotChar(0)).toBe('😀')
    expect(getSlotChar(1)).toBe('')
    expect(getActiveSlotIndex()).toBe(1)
  })

  it('treats a flag emoji (regional indicator pair) as one slot', async () => {
    render(() => (<VOtpInput type="text" />))
    const input = getInput()
    await focusInput()
    const lock = await commands.getLock()
    await navigator.clipboard.writeText('🇨🇦')
    await userEvent.paste()
    await commands.releaseLock(lock)

    expect(input.value).toBe('🇨🇦')
    expect(getSlotChar(0)).toBe('🇨🇦')
    expect(getSlotChar(1)).toBe('')
    expect(getActiveSlotIndex()).toBe(1)
  })

  it('treats a ZWJ family sequence as one slot', async () => {
    render(() => (<VOtpInput type="text" />))
    await focusInput()
    const lock = await commands.getLock()
    // 👨‍👩‍👧 = man + ZWJ + woman + ZWJ + girl, multiple codepoints, one glyph
    await navigator.clipboard.writeText('👨‍👩‍👧')
    await userEvent.paste()
    await commands.releaseLock(lock)

    expect(getSlotChar(0)).toBe('👨‍👩‍👧')
    expect(getSlotChar(1)).toBe('')
    expect(getActiveSlotIndex()).toBe(1)
  })

  it('places consecutive emojis into separate slots', async () => {
    render(() => (<VOtpInput type="text" />))
    const input = getInput()
    await focusInput()
    const lock = await commands.getLock()
    await navigator.clipboard.writeText('😀😎🎉')
    await userEvent.paste()
    await commands.releaseLock(lock)

    expect(input.value).toBe('😀😎🎉')
    expect(getSlotChar(0)).toBe('😀')
    expect(getSlotChar(1)).toBe('😎')
    expect(getSlotChar(2)).toBe('🎉')
    expect(getActiveSlotIndex()).toBe(3)
  })

  it('clamps pasted emojis by codepoint count, not code units', async () => {
    render(() => (<VOtpInput type="text" length={ 4 } />))
    const input = getInput()
    await focusInput()
    const lock = await commands.getLock()
    // 5 emojis (10 code units) into 4 slots — model keeps exactly 4 codepoints,
    // last slot highlighted.
    await navigator.clipboard.writeText('😀😎🎉🚀🎯')
    await userEvent.paste()
    await commands.releaseLock(lock)

    expect(Array.from(input.value)).toHaveLength(4)
    expect(input.value).toBe('😀😎🎉🚀')
    expect(getActiveSlotIndex()).toBe(3)
  })

  it('routes slot clicks correctly past a multi-codepoint grapheme', async () => {
    const modelValue = ref('1🇨🇦34🚀')
    render(() => (
      <VOtpInput
        type="text"
        modelValue={ modelValue.value }
        onUpdate:modelValue={ val => { modelValue.value = val } }
      />
    ))
    await focusInput()

    // Slots before the flag emoji are at predictable code-unit positions.
    await userEvent.click(getSlots()[2])
    expect(getActiveSlotIndex()).toBe(2)

    // Slots after the flag emoji must also land on the clicked slot
    // (regression: they used to all collapse onto slot 2).
    await userEvent.click(getSlots()[3])
    expect(getActiveSlotIndex()).toBe(3)

    await userEvent.click(getSlots()[4])
    expect(getActiveSlotIndex()).toBe(4)

    await userEvent.click(getSlots()[5])
    expect(getActiveSlotIndex()).toBe(5)
  })

  it('handles mobile OTP autofill', async () => {
    render(() => (<VOtpInput />))
    const input = getInput()

    await focusInput()
    await userEvent.keyboard('123456')

    expect(input.value).toBe('123456')
    expect(getActiveSlotIndex()).toBe(5)
  })

  it('advances while a latin word stays in composition', async () => {
    render(() => (<VOtpInput type="text" />))
    const input = getInput()

    await focusInput()
    input.dispatchEvent(new CompositionEvent('compositionstart', { data: '' }))
    for (const word of ['a', 'ab', 'abc', 'abcd']) {
      input.dispatchEvent(new CompositionEvent('compositionupdate', { data: word }))
      input.value = word
      input.setSelectionRange(word.length, word.length)
      input.dispatchEvent(new InputEvent('input', { data: word, inputType: 'insertCompositionText', isComposing: true }))
      input.dispatchEvent(new Event('selectionchange'))
      await waitAnimationFrame()

      expect(input.selectionStart).toBe(word.length)
      expect(getActiveSlotIndex()).toBe(word.length)
    }
    input.dispatchEvent(new CompositionEvent('compositionend', { data: 'abcd' }))
    await waitAnimationFrame()

    expect(input.value).toBe('abcd')
    expect(getActiveSlotIndex()).toBe(4)
  })

  describe('finish with composition', () => {
    async function compose (input: HTMLInputElement, words: string[], result: string) {
      input.dispatchEvent(new CompositionEvent('compositionstart', { data: '' }))
      for (const word of words) {
        input.dispatchEvent(new CompositionEvent('compositionupdate', { data: word }))
        input.value = word
        input.dispatchEvent(new InputEvent('input', { data: word, inputType: 'insertCompositionText', isComposing: true }))
        await nextTick()
      }
      input.value = result
      input.dispatchEvent(new CompositionEvent('compositionend', { data: result }))
      await nextTick()
    }

    it.each([
      ['latin letters', ['a', 'ab', 'abc', 'abcd'], 'abcd'],
      ['kana', ['に', 'にほ', 'にほん', 'にほんご'], '日本語版'],
      ['pinyin', ['z', 'zh', 'zho', 'zhon'], '中文输入'],
    ])('emits once with the final value: %s', async (_, words, result) => {
      const onFinish = vi.fn()
      render(() => (<VOtpInput type="text" length={ 4 } onFinish={ onFinish } />))

      await focusInput()
      await compose(getInput(), words, result)
      expect(onFinish).toHaveBeenCalledExactlyOnceWith(result)
    })

    it('does not emit when the final value is incomplete', async () => {
      const onFinish = vi.fn()
      render(() => (<VOtpInput type="text" length={ 4 } onFinish={ onFinish } />))

      await focusInput()
      await compose(getInput(), ['z', 'zh', 'zho', 'zhon'], '中')
      expect(onFinish).not.toHaveBeenCalled()
    })

    it.each([
      ['latin letters', ['a', 'ab', 'abc', 'abcd'], 'abcd'],
      ['kana', ['に', 'にほ', 'にほん'], '日本語版'],
    ])('emits again for the same value after clearing during composition: %s', async (_, words, result) => {
      const model = ref('')
      const onFinish = vi.fn()
      render(() => (<VOtpInput type="text" length={ 4 } v-model={ model.value } onFinish={ onFinish } />))

      await focusInput()
      const input = getInput()
      await compose(input, words, result)
      expect(onFinish).toHaveBeenCalledTimes(1)

      input.addEventListener('compositionstart', () => { model.value = '' }, { once: true })
      await compose(input, words, result)
      expect(onFinish).toHaveBeenCalledTimes(2)
      expect(onFinish).toHaveBeenLastCalledWith(result)
    })

    it('does not emit again when a complete value is not changed', async () => {
      const onFinish = vi.fn()
      render(() => (<VOtpInput type="text" length={ 4 } modelValue="abcd" onFinish={ onFinish } />))

      await focusInput()
      await compose(getInput(), ['abcd'], 'abcd')
      expect(onFinish).not.toHaveBeenCalled()
    })
  })

  it('selects correct slot when clicking a filled slot', async () => {
    render(() => (<VOtpInput />))
    const input = getInput()

    await focusInput()
    await userEvent.keyboard('12345')
    expect(getActiveSlotIndex()).toBe(5)

    await clickSlot(input, 2)
    expect(getActiveSlotIndex()).toBe(2)

    await clickSlot(input, 0)
    expect(getActiveSlotIndex()).toBe(0)

    await clickSlot(input, 4)
    expect(getActiveSlotIndex()).toBe(4)
  })

  it('redirects to caret position when clicking an empty slot', async () => {
    render(() => (<VOtpInput />))
    const input = getInput()

    await focusInput()
    await userEvent.keyboard('12')
    expect(getActiveSlotIndex()).toBe(2)

    await clickSlot(input, 5)
    expect(getActiveSlotIndex()).toBe(2)

    await clickSlot(input, 3)
    expect(getActiveSlotIndex()).toBe(2)
  })

  it('renders merged layout with single group', async () => {
    render(() => (<VOtpInput merged />))
    const group = screen.getByCSS('.v-otp-group--merged')
    expect(group).toBeTruthy()

    const fields = screen.getAllByCSS('.v-otp-group--merged .v-field')
    expect(fields).toHaveLength(6)
  })

  it('renders custom layout with sub-components', async () => {
    render(() => (
      <VOtpInput>
        {{
          fields: () => (
            <>
              <VOtpGroup merged>
                <VOtpField index={ 0 } />
                <VOtpField index={ 1 } />
                <VOtpField index={ 2 } />
              </VOtpGroup>
              <VOtpSeparator />
              <VOtpGroup merged>
                <VOtpField index={ 3 } />
                <VOtpField index={ 4 } />
                <VOtpField index={ 5 } />
              </VOtpGroup>
            </>
          ),
        }}
      </VOtpInput>
    ))

    const groups = screen.getAllByCSS('.v-otp-group--merged')
    expect(groups).toHaveLength(2)

    const separators = screen.getAllByCSS('.v-otp-input__divider')
    expect(separators).toHaveLength(1)

    const fields = screen.getAllByCSS('.v-field')
    expect(fields).toHaveLength(6)
  })

  it('supports click-to-select in custom layout', async () => {
    render(() => (
      <VOtpInput>
        {{
          fields: () => (
            <>
              <VOtpGroup merged>
                <VOtpField index={ 0 } />
                <VOtpField index={ 1 } />
                <VOtpField index={ 2 } />
              </VOtpGroup>
              <VOtpSeparator />
              <VOtpGroup merged>
                <VOtpField index={ 3 } />
                <VOtpField index={ 4 } />
                <VOtpField index={ 5 } />
              </VOtpGroup>
            </>
          ),
        }}
      </VOtpInput>
    ))
    const input = getInput()

    await focusInput()
    await userEvent.keyboard('123456')
    expect(getActiveSlotIndex()).toBe(5)

    await clickSlot(input, 3)
    expect(getActiveSlotIndex()).toBe(3)
  })

  it('blocks non-numeric characters with numeric pattern', async () => {
    render(() => (<VOtpInput pattern="numeric" />))
    const input = getInput()

    await focusInput()
    await userEvent.keyboard('1a2b3c')

    expect(input.value).toBe('123')
    expect(getActiveSlotIndex()).toBe(3)
  })

  it('filters characters with custom RegExp pattern', async () => {
    render(() => (<VOtpInput pattern={ /[A-F0-9]/ } />))
    const input = getInput()

    await focusInput()
    await userEvent.keyboard('A1GZ3F')

    expect(input.value).toBe('A13F')
    expect(getActiveSlotIndex()).toBe(4)
  })

  it('filters pasted content with pattern', async () => {
    render(() => (<VOtpInput pattern="alpha" />))
    const input = getInput()

    await focusInput()
    const lock = await commands.getLock()
    await navigator.clipboard.writeText('a1b2c3')
    await userEvent.paste()
    await commands.releaseLock(lock)

    expect(input.value).toBe('abc')
    expect(getActiveSlotIndex()).toBe(3)
  })

  showcase({ stories })
})
