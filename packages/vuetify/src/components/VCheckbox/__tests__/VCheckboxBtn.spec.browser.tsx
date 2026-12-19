import { VCheckboxBtn } from '../'

// Utilities
import { render, screen, userEvent, waitIdle } from '@test'
import { ref } from 'vue'

describe('VCheckboxBtn', () => {
  it('should function without v-model', async () => {
    render(() => (
      <VCheckboxBtn />
    ))

    const input = screen.getByCSS('input')

    await userEvent.click(input)
    expect(input).toBeChecked()

    await userEvent.click(input)
    expect(input).not.toBeChecked()
  })

  it('should function with v-model', async () => {
    const model = ref(false)
    render(() => (
      <VCheckboxBtn v-model={ model.value } />
    ))

    const input = screen.getByCSS('input')

    await userEvent.click(input)
    expect(input).toBeChecked()
    expect(model.value).toBe(true)

    await userEvent.click(input)
    expect(input).not.toBeChecked()
    expect(model.value).toBe(false)
  })

  it('should display indeterminate status', async () => {
    render(() => (
      <VCheckboxBtn modelValue={ false } indeterminate />
    ))

    const input = screen.getByCSS('input')
    expect(input).toBePartiallyChecked()
  })

  it('should not update input checked state when it is readonly', async () => {
    const model = ref(false)
    render(() => (
      <VCheckboxBtn v-model={ model.value } readonly />
    ))

    const input = screen.getByCSS('input')

    await userEvent.click(input!)
    expect(input).not.toBeChecked()
    expect(model.value).toBe(false)
  })

  it('should keep indeterminate state when it is readonly', async () => {
    render(() => (
      <VCheckboxBtn modelValue={ false } indeterminate readonly />
    ))

    const input = screen.getByCSS('input')

    await userEvent.click(input)
    expect(input).toBePartiallyChecked()
  })

  it('should keep indeterminate set by the parent in response to a change', async () => {
    const model = ref(true)
    const indeterminate = ref(false)
    render(() => (
      <VCheckboxBtn
        modelValue={ model.value }
        indeterminate={ indeterminate.value }
        onUpdate:modelValue={ v => {
          model.value = v
          indeterminate.value = !v
        }}
      />
    ))

    const input = screen.getByCSS('input')

    await userEvent.click(input)
    await waitIdle()
    expect(model.value).toBe(false)
    expect(input).toBePartiallyChecked()
  })
})
