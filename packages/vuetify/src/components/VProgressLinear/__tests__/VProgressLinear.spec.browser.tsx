// Components
import { VProgressLinear } from '../VProgressLinear'
import { VLocaleProvider } from '@/components/VLocaleProvider'

// Utilities
import { render, screen, showcase, userEvent, wait } from '@test'
import { ref } from 'vue'

const stories = {
  'With value': <VProgressLinear modelValue="25" />,
  'With height': <VProgressLinear modelValue="25" height="50" />,
  'With reverse': <VProgressLinear modelValue="25" reverse />,
  'With rtl': (
    <VLocaleProvider rtl>
      <VProgressLinear modelValue="25" />
    </VLocaleProvider>
  ),
  'With rtl and reverse': (
    <VLocaleProvider rtl>
      <VProgressLinear modelValue="25" reverse />
    </VLocaleProvider>
  ),
  'With colors': <VProgressLinear modelValue="25" color="secondary" bgColor="error" />,
  Hidden: <VProgressLinear modelValue="25" active={ false } />,
  'With slot': (
    <VProgressLinear modelValue="25" height="20">
      {{
        default: props => <div>{ props.value }%</div>,
      }}
    </VProgressLinear>
  ),
  'Split variant': <VProgressLinear modelValue="40" variant="split" />,
  'Split variant with buffer': <VProgressLinear modelValue="40" bufferValue="70" variant="split" />,
  'Rounded bar with buffer': (
    <div class="d-flex flex-column ga-3 w-100">
      <VProgressLinear height="16" modelValue="30" bufferValue="50" rounded />
      <VProgressLinear height="16" modelValue="40" bufferValue="60" roundedBar />
      <VProgressLinear height="16" modelValue="70" bufferValue="90" rounded="md" roundedBar />
      <VProgressLinear height="16" modelValue="30" bufferValue="50" rounded reverse />
      <VProgressLinear height="16" modelValue="40" bufferValue="60" roundedBar reverse />
      <VProgressLinear height="16" modelValue="70" bufferValue="90" rounded="md" roundedBar reverse />
    </div>
  ),
}

describe('VProgressLinear', () => {
  it('supports clickable prop', async () => {
    const model = ref(0)
    render(() => (
      <VProgressLinear
        v-model={ model.value }
        style="width: 100px"
        clickable
      />
    ))

    await userEvent.click(screen.getByCSS('.v-progress-linear'))
    expect(model.value).toBe(50)
    await wait(300)
    expect(screen.getByCSS('.v-progress-linear__determinate').clientWidth).toBe(50)
  })

  it('should apply opacity to the progress bar', async () => {
    render(() => (
      <>
        <VProgressLinear class="determinate" modelValue="25" opacity="0.4" />
        <VProgressLinear class="indeterminate" indeterminate opacity="0.4" />
        <VProgressLinear class="wavy" modelValue="25" shape="wavy" opacity="0.4" style="width: 200px" />
      </>
    ))

    expect(screen.getByCSS('.determinate .v-progress-linear__determinate')).toHaveStyle({ opacity: '0.4' })
    const bars = screen.getAllByCSS('.indeterminate .v-progress-linear__indeterminate:is(.long, .short)')
    expect(bars).toHaveLength(2)
    for (const bar of bars) {
      expect(bar).toHaveStyle({ opacity: '0.4' })
    }

    await expect.poll(() => screen.queryByCSS('.wavy .v-progress-linear__wave')).toBeTruthy()
    expect(screen.getByCSS('.wavy .v-progress-linear__wave')).toHaveStyle({ opacity: '0.4' })
  })

  it('should not measure the element on mount', async () => {
    const spy = vi.spyOn(Element.prototype, 'getBoundingClientRect')
    render(() => <VProgressLinear active={ false } indeterminate />)
    await wait()

    expect(spy).not.toHaveBeenCalled()
    spy.mockRestore()
  })

  showcase({ stories })
})
