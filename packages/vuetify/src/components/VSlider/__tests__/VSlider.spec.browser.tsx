// Components
import { VSlider } from '../VSlider'

// Utilities
import { commands, page, render, screen, showcase, userEvent } from '@test'
import { ref } from 'vue'

const stories = {
  'Thumb label': <VSlider thumbLabel="always" />,
  'With icons': <VSlider prependIcon="$vuetify" appendIcon="$vuetify" />,
  'With messages': <VSlider messages="This is a message" />,
  Disabled: <VSlider disabled />,
  Ticks: (
    <>
      <VSlider ticks={[0, 2, 8, 10]} min="0" max="10" step="1" showTicks="always" />
      <VSlider ticks={{ 0: 'a', 5: 'b', 10: 'c' }} min="0" max="10" step="1" showTicks="always" />
    </>
  ),
  Vertical: (
    <>
      <VSlider direction="vertical" thumbLabel="always" />
      <VSlider direction="vertical" prependIcon="$vuetify" appendIcon="$vuetify" />
      <VSlider direction="vertical" messages="This is a message" />
      <VSlider direction="vertical" ticks={[0, 2, 8, 10]} min="0" max="10" step="1" showTicks="always" />
      <VSlider direction="vertical" ticks={{ 0: 'a', 5: 'b', 10: 'c' }} min="0" max="10" step="1" showTicks="always" />
    </>
  ),
}

describe('VSlider', () => {
  it('should react to clicking on track', async () => {
    const model = ref()
    render(() => <VSlider v-model={ model.value } />)

    await userEvent.click(screen.getByCSS('.v-slider-track'))
    expect(model.value).toBeDefined()
  })

  it.each(['default', 'pill'] as const)('should fill track from the end when reversed (%s)', async variant => {
    render(() => <VSlider variant={ variant } modelValue={ 30 } reverse />)

    const track = screen.getByCSS('.v-slider-track').getBoundingClientRect()
    const fill = screen.getByCSS('.v-slider-track__fill').getBoundingClientRect()

    expect(fill.right).toBeCloseTo(track.right, 0)
    expect(fill.width).toBeLessThan(track.width / 2)
  })

  it.each(['default', 'pill'] as const)('should fill track from the center to the thumb when centered (%s)', async variant => {
    render(() => <VSlider variant={ variant } modelValue={ 20 } centered />)

    const track = screen.getByCSS('.v-slider-track').getBoundingClientRect()
    const fill = screen.getByCSS('.v-slider-track__fill').getBoundingClientRect()
    const center = track.left + track.width / 2

    expect(fill.left).toBeGreaterThan(track.left + track.width * 0.15)
    expect(fill.right).toBeLessThanOrEqual(center)
    expect(fill.right).toBeGreaterThan(center - 8)
  })

  it('should treat reverse bound to undefined as not reversed', async () => {
    render(() => <VSlider modelValue={ 20 } reverse={ undefined } />)

    expect(screen.getByCSS('.v-slider-thumb').style.getPropertyValue('--v-slider-thumb-position')).toBe('20%')
  })

  it('should show focus ring only after keyboard interaction', async () => {
    render(() => <VSlider />)

    await userEvent.click(screen.getByCSS('.v-slider-track'))
    await expect.element(screen.getByCSS('.v-slider-thumb')).toHaveFocus()
    expect(screen.getByCSS('.v-slider-thumb')).not.toHaveClass('v-slider-thumb--focus-visible')

    await userEvent.keyboard('{ArrowRight}')
    await expect.element(screen.getByCSS('.v-slider-thumb')).toHaveClass('v-slider-thumb--focus-visible')

    await userEvent.click(screen.getByCSS('.v-slider-thumb'))
    await expect.element(screen.getByCSS('.v-slider-thumb')).not.toHaveClass('v-slider-thumb--focus-visible')
  })

  it('should move inner icon past the thumb when the fill is too short', async () => {
    const model = ref(50)
    render(() => <VSlider v-model={ model.value } variant="pill" prependInnerIcon="$minus" />)

    const icon = screen.getByCSS('.v-slider__inner-icon')
    await expect.element(icon).not.toHaveClass('v-slider__inner-icon--flipped')

    model.value = 2
    await expect.element(icon).toHaveClass('v-slider__inner-icon--flipped')
  })

  it('should allow user to drag thumb', async () => {
    const model = ref()
    render(() => <VSlider v-model={ model.value } />)

    await commands.drag([100, 15], [200, 15])
    expect(model.value).toBeDefined()
  })

  it('should allow user to interact using keyboard', async () => {
    const values: number[] = []

    render(() => (
      <VSlider
        max="20"
        step="1"
        onUpdate:modelValue={ (v: number) => values.push(v) }
      />
    ))

    await userEvent.tab()
    await userEvent.keyboard('{ArrowRight}{ArrowRight}')
    await userEvent.keyboard('{ArrowLeft}')
    await userEvent.keyboard('{Control>}{ArrowRight}')
    await userEvent.keyboard('{Control>}{ArrowLeft}')
    await userEvent.keyboard('{Shift>}{ArrowRight}')
    await userEvent.keyboard('{Shift>}{ArrowLeft}')
    await userEvent.keyboard('{PageUp}')
    await userEvent.keyboard('{PageDown}')
    await userEvent.keyboard('{End}')
    await userEvent.keyboard('{Home}')

    expect(values).toEqual([1, 2, 1, 3, 1, 4, 1, 11, 1, 20, 0])
  })

  it('should show thumb-label when focused', async () => {
    render(() => (
      <VSlider class="ma-8" thumbLabel />
    ))

    expect(screen.getByCSS('.v-slider-thumb__label')).not.toBeVisible()
    await userEvent.click(screen.getByCSS('.v-slider-thumb'))
    await expect.element(screen.getByCSS('.v-slider-thumb__label')).toBeVisible()
  })

  it('should respect step prop', async () => {
    const model = ref()
    render(() => (
      <VSlider
        min="0"
        max="10"
        step="2"
        v-model={ model.value }
      />
    ))

    await userEvent.tab()
    await userEvent.keyboard('{ArrowRight}')
    expect(model.value).toBe(2)
  })

  it.each([
    [{ max: 1, step: 0.1 }, '{ArrowRight}{ArrowRight}{ArrowRight}', [0.1, 0.2, 0.3]],
    [{ max: 255, step: 1 }, '{PageUp}{PageUp}', [26, 52]],
    [{ max: 104, step: 10 }, '{End}{ArrowLeft}{End}{Control>}{ArrowLeft}{/Control}', [104, 100, 104, 80]],
    [{ max: 1249.5, step: 10 }, '{End}{ArrowLeft}', [1249.5, 1240]],
    [{ max: 4.9, step: 0.7 }, '{End}{ArrowLeft}', [4.9, 4.2]],
    [{ min: -74.1, max: -74.09, step: 1e-6 }, '{Home}{End}{ArrowLeft}', [-74.1, -74.09, -74.090001]],
    [{ min: 51.4, max: 53.59, step: 1e-6 }, '{End}{ArrowLeft}', [53.59, 53.589999]],
    [{ max: 0.556, step: 1e-8 }, '{End}{ArrowLeft}', [0.556, 0.55599999]],
  ])('should keep keyboard values on the step, props: %o', async (sliderProps, keys, expected) => {
    const values: number[] = []

    render(() => (
      <VSlider
        { ...sliderProps }
        onUpdate:modelValue={ (v: number) => values.push(v) }
      />
    ))

    await userEvent.tab()
    await userEvent.keyboard(keys)

    expect(values).toEqual(expected)
  })

  it('should not go above max when it has more decimals than step', async () => {
    await page.viewport(500, 500)

    const model = ref(0)

    render(() => (
      <VSlider
        max="99.99"
        step="1"
        v-model={ model.value }
      />
    ))

    await commands.drag([8, 16], [495, 16])

    expect(model.value).toBe(99.99)
    expect(screen.getByRole('slider')).toHaveAttribute('aria-valuenow', '99.99')
  })

  it.each([
    [{ max: 99.99, step: 1 }, 99.99, '99.99'],
    [{ max: 99.99, step: 1 }, 99, '99'],
    [{ max: 10, step: 0.1 }, 10, '10.0'],
    [{ max: 10 }, 2.345, '2.3'],
  ])('should show the actual value in thumb label, props: %o value: %s', (sliderProps, value, expected) => {
    render(() => <VSlider { ...sliderProps } modelValue={ value } thumbLabel="always" />)

    expect(screen.getByCSS('.v-slider-thumb__label')).toHaveTextContent(new RegExp(`^${expected}$`))
  })

  it('should render icons with actions', async () => {
    const onClickPrepend = vi.fn()
    const onClickAppend = vi.fn()

    render(() => (
      <VSlider
        prependIcon="mdi-magnify-minus-outline"
        appendIcon="mdi-magnify-plus-outline"
        onClick:prepend={ onClickPrepend }
        onClick:append={ onClickAppend }
      />
    ))

    await userEvent.click(screen.getByCSS('.mdi-magnify-minus-outline'))
    await userEvent.click(screen.getByCSS('.mdi-magnify-plus-outline'))

    expect(onClickPrepend).toHaveBeenCalledTimes(1)
    expect(onClickAppend).toHaveBeenCalledTimes(1)
  })

  it('should emit start and end events', async () => {
    await page.viewport(500, 500)

    const onStart = vi.fn()
    const onEnd = vi.fn()
    const model = ref()

    render(() => (
      <VSlider
        onStart={ onStart }
        onEnd={ onEnd }
        v-model={ model.value }
      />
    ))

    await commands.drag([8, 16], [250, 16])

    expect(onStart).toHaveBeenCalledExactlyOnceWith(0)
    expect(onEnd).toHaveBeenCalledTimes(1)
    expect(model.value).toBeCloseTo(50, 0)
  })

  // https://github.com/vuetifyjs/vuetify/issues/16634
  it('should respect the decimals from both step and min', async () => {
    await page.viewport(500, 500)

    const values: number[] = []

    render(() => (
      <VSlider
        modelValue={ 1.001 }
        step={ 1.001 }
        min={ 1.0001 }
        max={ 10 }
        thumbLabel
        onUpdate:modelValue={ (v: number) => values.push(v) }
      />
    ))

    await commands.drag(
      [15, 15],
      [80, 15], // move to 1st step
      [300, 15], // move to 2nd step
      [500, 15], // move to 3rd step
    )

    expect(new Set(values)).toEqual(new Set([2.0011, 6.0051, 10]))
  })

  showcase({ stories })
})
