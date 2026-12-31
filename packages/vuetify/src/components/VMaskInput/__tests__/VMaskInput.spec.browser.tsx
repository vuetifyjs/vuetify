import { VMaskInput } from '../VMaskInput'

// Utilities
import { commands, render, screen, userEvent } from '@test'
import { ref } from 'vue'

async function paste (text: string) {
  const lock = await commands.getLock()
  await navigator.clipboard.writeText(text)
  await userEvent.paste()
  await commands.releaseLock(lock)
}

const octet = { size: 3, max: 255, pad: false }
const ip = [octet, '.', octet, '.', octet, '.', octet]

describe('VMaskInput', () => {
  it('should mask model-value but keep v-model intact', async () => {
    const inputValue = ref('4567')
    render(() => (
      <VMaskInput
        v-model={ inputValue.value }
        mask="(###) #"
      />
    ))

    await expect.element(screen.getByCSS('input')).toHaveValue('(456) 7')
    expect(inputValue.value).toBe('4567')
  })

  it('should mask model-value and also return v-model to be masked value', async () => {
    const inputValue = ref('4567')
    render(() => (
      <VMaskInput
        v-model={ inputValue.value }
        mask="(###) #"
        returnMaskedValue
      />
    ))

    await expect.element(screen.getByCSS('input')).toHaveValue('(456) 7')
    expect(inputValue.value).toBe('(456) 7')
  })

  it('keeps selected text when typing a character the mask rejects', async () => {
    const model = ref('4567')
    render(() => <VMaskInput v-model={ model.value } mask="(###) #" />)
    const input = screen.getByCSS('input') as HTMLInputElement
    await userEvent.click(input)
    input.select()
    await userEvent.keyboard('r')
    expect(input.value).toBe('(456) 7')
    expect(model.value).toBe('4567')

    await userEvent.keyboard('1')
    expect(model.value).toBe('1')
  })

  it('should clear the input when clear icon is clicked', async () => {
    const inputValue = ref('(456) 7')

    render(() => (
      <VMaskInput
        v-model={ inputValue.value }
        mask="(###) #"
        clearable
      />
    ))

    await userEvent.click(screen.getByLabelText('Clear'))
    expect(inputValue.value).toBe('')
  })

  it.each([
    { mask: '##/##', value: '12/26' },
    { mask: ip, value: '10.0.0.1' },
  ])('should submit the form with $value on Enter', async ({ mask, value }) => {
    const model = ref(value)
    const onSubmit = vi.fn((e: Event) => e.preventDefault())
    render(() => (
      <form onSubmit={ onSubmit }>
        <VMaskInput v-model={ model.value } mask={ mask } returnMaskedValue />
      </form>
    ))
    const input = screen.getByCSS('input') as HTMLInputElement

    await userEvent.click(input)
    input.select()
    await userEvent.keyboard('{Enter}')

    expect(onSubmit).toHaveBeenCalledTimes(1)
    expect(model.value).toBe(value)
  })

  describe('Caret Position and Formatting', () => {
    const renderComponent = ({
      defaultModel = '(AS)-123-XYZ-45-67',
      defaultMask = '(AA)-###-NNN-##-##',
    }: {
      defaultModel?: string
      defaultMask?: string
    } = {}) => {
      const model = ref(defaultModel)

      const wrapper = render(() => (
        <VMaskInput
          v-model={ model.value }
          mask={ defaultMask }
          returnMaskedValue
        />
      ))

      const input = screen.getByCSS('input') as HTMLInputElement

      const insertCaretAt = async (start: number, end?: number) => {
        await userEvent.click(input)
        input.setSelectionRange(start, end || start)
        return input.selectionStart
      }

      return {
        model,
        input,
        wrapper,
        insertCaretAt,
      }
    }

    it.each([
      { inputCaret: [12], inputText: '1', outputText: '(AS)-123-XYZ-15-67', outputCaret: 14 },
      { inputCaret: [11, 14], inputText: '1', outputText: '(AS)-123-XY1-_5-67', outputCaret: 13 },
    ])('should type $inputText at $inputCaret into $outputText', async ({ inputText, inputCaret, outputText, outputCaret }) => {
      const { input, model, insertCaretAt } = renderComponent()

      await insertCaretAt(inputCaret[0], inputCaret[1])
      await userEvent.type(input, inputText)

      expect(model.value).toBe(outputText)
      expect(input.selectionStart).toBe(outputCaret)
    })

    it.each([
      { key: 'Backspace', inputCaret: [15], outputText: '(AS)-123-XYZ-4_-67', outputCaret: 14 },
      { key: 'Backspace', inputCaret: [11, 14], outputText: '(AS)-123-XY_-_5-67', outputCaret: 11 },
      { key: 'Delete', inputCaret: [14], outputText: '(AS)-123-XYZ-4_-67', outputCaret: 14 },
    ])('should turn $inputCaret into $outputText on $key', async ({ key, inputCaret, outputText, outputCaret }) => {
      const { input, model, insertCaretAt } = renderComponent()

      await insertCaretAt(inputCaret[0], inputCaret[1])
      await userEvent.keyboard(`{${key}}`)

      expect(model.value).toBe(outputText)
      expect(input.selectionStart).toBe(outputCaret)
    })

    it('should erase one slot when deleting a word', async () => {
      const { input, model, insertCaretAt } = renderComponent({ defaultModel: '1234 5678', defaultMask: '#### ####' })

      await insertCaretAt(4)
      await userEvent.keyboard('{Control>}{Backspace}{/Control}')

      expect(model.value).toBe('123_ 5678')
      expect(input.selectionStart).toBe(3)
    })

    it('should leave gaps when cutting', async () => {
      const { input, model, insertCaretAt } = renderComponent()

      await insertCaretAt(11, 14)
      await userEvent.keyboard('{ControlOrMeta>}x{/ControlOrMeta}')

      expect(model.value).toBe('(AS)-123-XY_-_5-67')
      expect(input.selectionStart).toBe(11)
    })

    it.each([
      { inputCaret: [1, 3], inputText: '_CD', outputText: '(CD)-123-XYZ-45-67', outputCaret: 5 },
      { inputCaret: [11, 14], inputText: 'A0', outputText: '(AS)-123-XYA-05-67', outputCaret: 14 },
    ])('should paste $inputText at $inputCaret into $outputText', async ({ inputText, inputCaret, outputText, outputCaret }) => {
      const { input, model, insertCaretAt } = renderComponent()

      await insertCaretAt(inputCaret[0], inputCaret[1])
      await paste(inputText)

      expect(model.value).toBe(outputText)
      expect(input.selectionStart).toBe(outputCaret)
    })

    it('should reformat a value pasted over everything', async () => {
      const { input, model, insertCaretAt } = renderComponent({
        defaultModel: '0000000000000000',
        defaultMask: '####-####-####-####',
      })

      await insertCaretAt(0, input.value.length)
      await paste('98765432-reformat10987654')

      expect(model.value).toBe('9876-5432-1098-7654')
    })
  })

  describe('Validation', () => {
    it.each([
      { mask: '##/##', type: '1226{Backspace}{Backspace}' },
      { mask: ip, type: '10..0.1' },
    ])('should flag $type as incomplete', async ({ mask, type }) => {
      render(() => <VMaskInput mask={ mask } />)

      await userEvent.click(screen.getByCSS('input'))
      await userEvent.keyboard(type)

      await expect.element(screen.getByCSS('.v-input')).toHaveClass('v-input--error')
    })

    it.each([
      { mask: '##/##', type: '1226' },
      { mask: ip, type: '10.0.0.1' },
    ])('should accept complete $type', async ({ mask, type }) => {
      render(() => <VMaskInput mask={ mask } />)

      await userEvent.click(screen.getByCSS('input'))
      await userEvent.keyboard(type)

      await expect.element(screen.getByCSS('.v-input')).not.toHaveClass('v-input--error')
    })

    it('should validate on blur and show the rule message', async () => {
      render(() => (
        <>
          <VMaskInput mask="##/##" validateOn="blur" rules={[v => v.length === 4 || 'Enter MM/YY']} />
          <button>other</button>
        </>
      ))
      const input = screen.getByCSS('input')

      await userEvent.click(input)
      await userEvent.keyboard('12')
      expect(screen.getByCSS('.v-input')).not.toHaveClass('v-input--error')

      await userEvent.click(screen.getByText('other'))
      await expect.element(screen.getByCSS('.v-input')).toHaveClass('v-input--error')
      await expect.element(screen.getByText('Enter MM/YY')).toBeVisible()
    })
  })

  describe('Function mask', () => {
    const taxId = (value: string) => value.length > 11 ? '##.###.###/####-##' : '###.###.###-##'
    const card = (value: string) => /^3[47]/.test(value) ? '#### ###### #####' : '#### #### #### ####'

    it('should grow into the longer mask while typing', async () => {
      const model = ref()
      render(() => <VMaskInput v-model={ model.value } mask={ taxId } />)

      await userEvent.click(screen.getByCSS('input'))
      await userEvent.keyboard('12345678000195')

      expect(model.value).toBe('12345678000195')
    })

    it('should pick the mask before taking a paste', async () => {
      const model = ref('378282246310005')
      render(() => <VMaskInput v-model={ model.value } mask={ card } />)
      const input = screen.getByCSS('input') as HTMLInputElement

      await userEvent.click(input)
      input.select()
      await paste('4111 1111 1111 1111')

      expect(input.value).toBe('4111 1111 1111 1111')
      expect(model.value).toBe('4111111111111111')
    })

    it('should emit what a shorter mask keeps', async () => {
      const model = ref('1234567890')
      const mask = ref('### ### ####')
      render(() => <VMaskInput v-model={ model.value } mask={ mask.value } />)

      mask.value = '#### ####'

      await expect.poll(() => model.value).toBe('12345678')
    })

    it('should reformat a typed value when the mask changes', async () => {
      const model = ref('')
      render(() => (
        <VMaskInput v-model={ model.value } mask={ model.value.startsWith('37') ? '#### ###### #####' : '## ## ## ##' } />
      ))
      const input = screen.getByCSS('input') as HTMLInputElement

      await userEvent.click(input)
      await userEvent.keyboard('37')
      await expect.element(input).toHaveValue('37')
      await userEvent.keyboard('828224')

      await expect.element(input).toHaveValue('3782 8224')
      expect(input.selectionStart).toBe(9)
    })

    it('should reformat a typed value when the mask is replaced', async () => {
      const mask = ref('##/##')
      render(() => <VMaskInput mask={ mask.value } />)
      const input = screen.getByCSS('input') as HTMLInputElement

      await userEvent.click(input)
      await userEvent.keyboard('1234')
      mask.value = '##-##'

      await expect.element(input).toHaveValue('12-34')
    })
  })

  it('should keep the type of the model without a mask', () => {
    const counterValue = vi.fn(() => 0)
    render(() => <VMaskInput modelValue={ 5 as any } counter counterValue={ counterValue } />)

    expect(counterValue).toHaveBeenLastCalledWith(5)
  })

  describe('Segments', () => {
    const expiry = [{ size: 2, min: 1, max: 12 }, '/', { size: 2 }]

    it.each([
      { mask: ip, type: '10.0.0.1', to: '10.0.0.1' },
      { mask: expiry, type: '4', to: '04/' },
    ])('should type $type into $to', async ({ mask, type, to }) => {
      const model = ref()
      render(() => <VMaskInput v-model={ model.value } mask={ mask } />)

      await userEvent.click(screen.getByCSS('input'))
      await userEvent.keyboard(type)

      expect(model.value).toBe(to)
    })

    it.each([
      { selection: [2, 2], keys: '{Backspace}1' },
      { selection: [1, 1], keys: '{Delete}1' },
      { selection: [0, 2], keys: '11' },
    ])('should retype the month of 12/26 with $keys', async ({ selection, keys }) => {
      const model = ref('12/26')
      render(() => <VMaskInput v-model={ model.value } mask={ expiry } />)
      const input = screen.getByCSS('input') as HTMLInputElement

      await userEvent.click(input)
      input.setSelectionRange(selection[0], selection[1])
      await userEvent.keyboard(keys)

      expect(model.value).toBe('11/26')
    })

    it('should pad a half-typed segment on blur', async () => {
      render(() => <VMaskInput modelValue="12/26" mask={ expiry } />)
      const input = screen.getByCSS('input') as HTMLInputElement

      await userEvent.click(input)
      input.setSelectionRange(2, 2)
      await userEvent.keyboard('{Backspace}')
      await expect.element(input).toHaveValue('1/26')
      expect(input.selectionStart).toBe(1)

      await userEvent.tab()
      await expect.element(input).toHaveValue('01/26')
    })

    it('should not show leftovers of the placeholder after a half-typed segment', async () => {
      render(() => <VMaskInput modelValue="12/2" mask={ expiry } placeholder="MM/YY" />)
      const input = screen.getByCSS('input') as HTMLInputElement

      await userEvent.click(input)
      expect(screen.getByCSS('.v-mask-input__hint')).toHaveTextContent('12/2Y')

      input.setSelectionRange(2, 2)
      await userEvent.keyboard('{Backspace}')
      await expect.element(screen.getByCSS('.v-mask-input__hint')).toHaveTextContent(/^1\/2Y$/)
    })

    it('should submit the padded value on Enter', async () => {
      const submitted = vi.fn()
      render(() => (
        <form
          onSubmit={ (e: Event) => {
            e.preventDefault()
            submitted(new FormData(e.target as HTMLFormElement).get('expiry'))
          }}
        >
          <VMaskInput modelValue="12/26" mask={ expiry } name="expiry" />
        </form>
      ))
      const input = screen.getByCSS('input') as HTMLInputElement

      await userEvent.click(input)
      input.setSelectionRange(2, 2)
      await userEvent.keyboard('{Backspace}')
      await expect.element(input).toHaveValue('1/26')
      await userEvent.keyboard('{Enter}')

      expect(submitted).toHaveBeenCalledWith('01/26')
    })
  })
})
