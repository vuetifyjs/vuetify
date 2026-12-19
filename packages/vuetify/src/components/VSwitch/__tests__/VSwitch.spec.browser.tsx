import { VSwitch } from '../VSwitch'

// Utilities
import { gridOn, render, screen, showcase, userEvent, waitIdle } from '@test'
import { ref } from 'vue'

const contextColor = 'rgb(0, 0, 255)'
const color = 'rgb(255, 0, 0)'
const thumbColor = 'rgb(0, 255, 0)'
const sizes = ['x-small', 'small', 'default', 'large', 'x-large'] as const

const stories = {
  'Explicit color': gridOn([undefined], [true, false], (_, active) => (
    <div style={{ color: contextColor }}>
      <VSwitch modelValue={ active } color={ color } />
    </div>
  )),
  'Inherited color': gridOn([undefined], [true, false], (_, active) => (
    <div style={{ color: contextColor }}>
      <VSwitch modelValue={ active } />
    </div>
  )),
  'No color': gridOn([undefined], [true, false], (_, active) => (
    <VSwitch modelValue={ active } />
  )),
  'Inset tonal': gridOn([color, undefined], [true, false], (color, active) => (
    <VSwitch modelValue={ active } color={ color } inset="tonal" />
  )),
  'Inset material': gridOn([color, undefined], [true, false], (color, active) => (
    <VSwitch modelValue={ active } color={ color } inset="material" />
  )),
  'Inset square': gridOn([color, undefined], [true, false], (color, active) => (
    <VSwitch modelValue={ active } color={ color } inset="square" />
  )),
  'Icons (no color)': gridOn([false, 'material'] as const, [true, false], (inset, active) => (
    <VSwitch modelValue={ active } inset={ inset } trueIcon="$complete" falseIcon="$close" />
  )),
  'Icons (color)': gridOn([false, 'tonal', 'material'] as const, [true, false], (inset, active) => (
    <VSwitch modelValue={ active } color={ color } inset={ inset } trueIcon="$complete" falseIcon="$close" />
  )),
  'Thumb color': gridOn([false, 'tonal', 'material'] as const, [true, false], (inset, active) => (
    <VSwitch modelValue={ active } color={ color } inset={ inset } thumbColor={ thumbColor } />
  )),
  Sizes: gridOn(sizes, [true, false], (size, active) => (
    <VSwitch modelValue={ active } color={ color } size={ size } />
  )),
}
const props = {
  loading: [true],
  indeterminate: [true],
}

describe('VSwitch', () => {
  showcase({ stories, props, component: VSwitch })

  it('should focus and blur from a ref', async () => {
    const cmp = ref<any>()

    render(() => <VSwitch ref={ cmp } />)
    await waitIdle()

    cmp.value.focus()
    expect(document.activeElement).toBe(screen.getByCSS('input[type="checkbox"]'))

    cmp.value.blur()
    expect(document.activeElement).not.toBe(screen.getByCSS('input[type="checkbox"]'))
  })

  it('should expose the VInput api it wraps and not shadow it', async () => {
    const cmp = ref<any>()

    render(() => <VSwitch ref={ cmp } />)
    await waitIdle()

    const missing = [
      'focus',
      'blur',
      'reset',
      'resetValidation',
      'validate',
    ].filter(k => typeof cmp.value[k] !== 'function')

    expect(missing).toEqual([])

    expect('isValid' in cmp.value).toBe(true)
    expect(cmp.value.validate()).toBeInstanceOf(Promise)
  })

  it('should stay indeterminate when the parent rejects an update', async () => {
    const onUpdateIndeterminate = vi.fn()

    render(() => (
      <VSwitch
        modelValue={ null }
        indeterminate
        onUpdate:modelValue={ () => {} }
        onUpdate:indeterminate={ onUpdateIndeterminate }
      />
    ))
    await waitIdle()

    const input = screen.getByCSS('input[type="checkbox"]') as HTMLInputElement
    await userEvent.click(input)
    await waitIdle()

    expect(onUpdateIndeterminate).not.toHaveBeenCalled()
    expect(input.indeterminate).toBe(true)
  })

  it('should keep indeterminate set by the parent in response to a change', async () => {
    const model = ref<boolean | null>(true)
    const indeterminate = ref(false)
    render(() => (
      <VSwitch
        modelValue={ model.value }
        indeterminate={ indeterminate.value }
        onUpdate:modelValue={ v => {
          model.value = v
          indeterminate.value = !v
        }}
      />
    ))
    await waitIdle()

    const input = screen.getByCSS('input[type="checkbox"]') as HTMLInputElement
    await userEvent.click(input)
    await waitIdle()

    expect(model.value).toBe(false)
    expect(input.indeterminate).toBe(true)
  })
})
