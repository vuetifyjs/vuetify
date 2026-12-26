import { VColorPicker } from '../VColorPicker'

// Utilities
import { render, screen, showcase, userEvent } from '@test'
import { within } from '@testing-library/vue'
import { nextTick, ref } from 'vue'

const stories = {
  'Without canvas': <VColorPicker hideCanvas />,
  'Without inputs': <VColorPicker hideInputs />,
  'Without sliders': <VColorPicker hideSliders />,
  Swatches: <VColorPicker showSwatches />,
  'Without eyedropper': <VColorPicker hideEyeDropper />,
}

describe('VColorPicker', () => {
  it('should default to emitting hex value if no value is provided', async () => {
    const update = vi.fn()
    render(() => (
      <VColorPicker onUpdate:modelValue={ update } />
    ))

    const canvas = screen.getByCSS('canvas')
    await userEvent.click(canvas)
    expect(update).toHaveBeenCalledTimes(1)
    expect(update).toHaveBeenCalledWith(expect.stringMatching(/^#[A-F0-9]{6}$/))
  })

  it('should emit hexa value if hexa value is provided', async () => {
    const update = vi.fn()
    render(() => (
      <VColorPicker modelValue="#ff00ff00" onUpdate:modelValue={ update } />
    ))

    const canvas = screen.getByCSS('canvas')
    await userEvent.click(canvas)
    expect(update).toHaveBeenCalledTimes(1)
    expect(update).toHaveBeenCalledWith(expect.stringMatching(/^#[A-F0-9]{8}$/))
  })

  it('should emit hex value if hex value is provided', async () => {
    const update = vi.fn()
    render(() => (
      <VColorPicker modelValue="#ff00ff" onUpdate:modelValue={ update } />
    ))

    const canvas = screen.getByCSS('canvas')
    await userEvent.click(canvas)
    expect(update).toHaveBeenCalledTimes(1)
    expect(update).toHaveBeenCalledWith(expect.stringMatching(/^#[A-F0-9]{6}$/))
  })

  it('should emit hsla value if hsla value is provided', async () => {
    const update = vi.fn()
    render(() => (
      <VColorPicker modelValue={{ h: 100, s: 0, l: 1, a: 1 }} onUpdate:modelValue={ update } />
    ))

    const canvas = screen.getByCSS('canvas')
    await userEvent.click(canvas)
    expect(update).toHaveBeenCalledTimes(1)
    expect(update).toHaveBeenCalledWith(expect.objectContaining({
      h: expect.any(Number),
      s: expect.any(Number),
      l: expect.any(Number),
      a: expect.any(Number),
    }))
  })

  it('should emit rgba value if rgba value is provided', async () => {
    const update = vi.fn()
    render(() => (
      <VColorPicker modelValue={{ r: 100, g: 20, b: 100, a: 1 }} onUpdate:modelValue={ update } />
    ))

    const canvas = screen.getByCSS('canvas')
    await userEvent.click(canvas)
    expect(update).toHaveBeenCalledTimes(1)
    expect(update).toHaveBeenCalledWith(expect.objectContaining({
      r: expect.any(Number),
      g: expect.any(Number),
      b: expect.any(Number),
      a: expect.any(Number),
    }))
  })

  it('should change saturation and brightness on the canvas with the keyboard', async () => {
    const model = ref({ h: 200, s: 0.5, v: 0.5, a: 1 })
    render(() => <VColorPicker v-model={ model.value } />)

    const canvas = screen.getByCSS('.v-color-picker-canvas')
    expect(canvas).toHaveAttribute('role', 'slider')
    expect(canvas).toHaveAccessibleName()
    canvas.focus()

    async function press (keys: string, s: number, v: number) {
      await userEvent.keyboard(keys)
      expect(model.value.h).toBeCloseTo(200, -1)
      expect(model.value.s).toBeCloseTo(s)
      expect(model.value.v).toBeCloseTo(v)
      await expect.poll(() => canvas.getAttribute('aria-valuetext'))
        .toBe(`Saturation ${Math.round(s * 100)}%, Brightness ${Math.round(v * 100)}%`)
    }

    await press('{ArrowRight}', 0.51, 0.5)
    await press('{ArrowUp}', 0.51, 0.51)
    await press('{ArrowLeft}{ArrowLeft}', 0.49, 0.51)
    await press('{ArrowDown}{ArrowDown}', 0.49, 0.49)
    await press('{Shift>}{ArrowRight}{ArrowUp}{/Shift}', 0.59, 0.59)
    await press('{PageDown}', 0.59, 0.49)
    await press('{PageUp}', 0.59, 0.59)
    await press('{Home}', 0.49, 0.59)
    await press('{End}', 0.59, 0.59)
    await press('{Control>}{ArrowLeft}{ArrowDown}{/Control}', 0.49, 0.49)
    await press('{Control>}{Shift>}{ArrowRight}{ArrowUp}{/Shift}{/Control}', 0.59, 0.59)
    await press('{Home>6/}', 0, 0.59)
    await press('{ArrowLeft}', 0, 0.59)
    await press('{End>11/}', 1, 0.59)
  })

  it('should ignore canvas keys when readonly and leave the tab order when disabled', async () => {
    const update = vi.fn()
    const disabled = ref(false)
    render(() => (
      <VColorPicker modelValue="#336699" readonly disabled={ disabled.value } onUpdate:modelValue={ update } />
    ))

    const canvas = screen.getByCSS('.v-color-picker-canvas')
    await userEvent.tab()
    expect(canvas).toHaveFocus()
    await userEvent.keyboard('{ArrowRight}{Home}')
    expect(update).not.toHaveBeenCalled()

    disabled.value = true
    await nextTick()
    expect(canvas).toHaveAttribute('tabindex', '-1')
  })

  it('should follow external changes after canvas keys that round to the same color', async () => {
    const model = ref('#000000')
    render(() => <VColorPicker v-model={ model.value } />)

    const canvas = screen.getByCSS('.v-color-picker-canvas')
    canvas.focus()
    await userEvent.keyboard('{ArrowRight}')
    expect(model.value).toBe('#000000')

    model.value = '#00FF00'
    await expect.poll(() => canvas.getAttribute('aria-valuetext')).toBe('Saturation 100%, Brightness 100%')
    expect(screen.getByCSS('.v-color-picker-preview__hue [role="slider"]')).toHaveAttribute('aria-valuenow', '120')
  })

  it('should hide mode switch if only one mode is enabled', () => {
    render(() => (
      <VColorPicker modes={['rgba']} />
    ))
    expect(screen.queryByCSS('.v-color-picker-edit > .v-btn')).toBeNull()
  })

  it('should hide alpha slider if mode does not include alpha', () => {
    render(() => (
      <VColorPicker modes={['rgb']} modelValue="#ff00ff" />
    ))
    expect(screen.queryByCSS('.v-color-picker-preview__alpha')).toBeNull()
  })

  it('should emit value when changing hue slider', async () => {
    const update = vi.fn()
    render(() => (
      <VColorPicker modelValue="#0000ff" onUpdate:modelValue={ update } />
    ))

    await userEvent.click(screen.getByCSS('.v-color-picker-preview__hue'))
    expect(update).toHaveBeenCalledTimes(1)
    expect(update).not.toHaveBeenCalledWith('#0000ff')
  })

  it('should emit value when changing alpha slider', async () => {
    const update = vi.fn()
    render(() => (
      <VColorPicker modelValue="#0000ff" onUpdate:modelValue={ update } />
    ))

    await userEvent.click(screen.getByCSS('.v-color-picker-preview__alpha'))
    // expect(update).toHaveBeenCalledTimes(1) // TODO: fix double update
    expect(update).not.toHaveBeenCalledWith('#0000ff')
  })

  it('should emit value when clicking on swatch', async () => {
    const update = vi.fn()
    render(() => (
      <VColorPicker showSwatches onUpdate:modelValue={ update } />
    ))

    const color = screen.getByCSS(
      '.v-color-picker-swatches__swatch:nth-of-type(5) .v-color-picker-swatches__color:nth-of-type(1)'
    )
    await userEvent.click(color)
    within(color).findByCSS('.v-icon')
    expect(update).toHaveBeenCalledTimes(1)
  })

  it('should support keyboard navigation and selection of swatches', async () => {
    const update = vi.fn()
    const colors = [['#ff0000', '#00ff00'], ['#0000ff']]
    render(() => (
      <>
        <VColorPicker
          hideCanvas
          hideInputs
          hideSliders
          showSwatches
          swatches={ colors }
          onUpdate:modelValue={ update }
        />
        <button>After swatches</button>
      </>
    ))

    const swatches = screen.getAllByCSS('.v-color-picker-swatches__color')
    const afterSwatches = screen.getByRole('button', { name: 'After swatches' })

    expect(swatches).toHaveLength(3)
    expect(swatches[0]).toHaveAttribute('role', 'button')
    expect(swatches[0]).toHaveAccessibleName()
    expect(swatches[0]).toHaveAttribute('tabindex', '0')
    expect(swatches[1]).toHaveAttribute('tabindex', '-1')
    expect(swatches[2]).toHaveAttribute('tabindex', '-1')

    await userEvent.tab()
    expect(swatches[0]).toHaveFocus()

    await userEvent.keyboard('{ArrowRight}')
    expect(swatches[2]).toHaveFocus()

    await userEvent.keyboard('{ArrowLeft}')
    expect(swatches[0]).toHaveFocus()

    await userEvent.keyboard('{ArrowDown}')
    expect(swatches[1]).toHaveFocus()

    await userEvent.keyboard('{ArrowUp}{Enter}')
    expect(swatches[0]).toHaveFocus()
    expect(update).toHaveBeenCalledTimes(1)

    await userEvent.keyboard('{ArrowRight}{Space}')
    expect(update).toHaveBeenCalledTimes(2)

    await userEvent.tab()
    expect(afterSwatches).toHaveFocus()
  })

  it('should navigate wrapped and uneven swatch columns', async () => {
    const lengths = [2, 2, 2, 1, 2, 2]
    render(() => (
      <VColorPicker
        hideCanvas
        hideInputs
        hideSliders
        showSwatches
        swatches={ lengths.map(length => Array(length).fill('#ff0000')) }
      />
    ))

    const swatches = screen.getAllByCSS('.v-color-picker-swatches__color')
    const columns = screen.getAllByCSS('.v-color-picker-swatches__swatch')
    expect(columns[5].offsetTop).toBeGreaterThan(columns[4].offsetTop)

    await userEvent.tab()
    await userEvent.keyboard('{ArrowRight}{ArrowRight}')
    expect(swatches[4]).toHaveFocus()

    await userEvent.keyboard('{ArrowDown}{ArrowDown}')
    expect(swatches[9]).toHaveFocus()

    await userEvent.keyboard('{ArrowUp}')
    expect(swatches[5]).toHaveFocus()

    await userEvent.keyboard('{ArrowRight}')
    expect(swatches[6]).toHaveFocus()
  })

  it('should not use global defaults for slider color', async () => {
    render(VColorPicker, null, {
      defaults: {
        VSlider: {
          color: 'primary',
          trackColor: 'primary',
          trackFillColor: 'primary',
        },
      },
    })

    expect(screen.queryByCSS('.bg-primary')).toBeNull()
    expect(screen.queryByCSS('.text-primary')).toBeNull()
  })

  it('should not show dot or input values if no color is set', async () => {
    render(VColorPicker)

    expect(screen.queryByCSS('.v-color-picker-canvas__dot')).toBeNull()
    screen.getAllByCSS('.v-color-picker-edit__input input').forEach(el => {
      expect(el).not.toHaveValue()
    })

    await userEvent.click(screen.getByCSS('canvas'))
    expect(screen.getByCSS('.v-color-picker-canvas__dot')).toBeVisible()
    screen.getAllByCSS('.v-color-picker-edit__input input').forEach(el => {
      expect(el).toHaveValue()
    })
  })

  it('should emit correct color when typing in hex field', async () => {
    const update = vi.fn()
    render(() => (
      <VColorPicker mode="hexa" onUpdate:modelValue={ update } />
    ))

    const input = screen.getByCSS('.v-color-picker-edit__input input')
    await userEvent.type(input, 'FF00CC')
    await userEvent.click(document.body)
    expect(update).toHaveBeenCalledTimes(1)
    expect(update).toHaveBeenCalledWith('#FF00CC')
  })

  showcase({ stories })
})
