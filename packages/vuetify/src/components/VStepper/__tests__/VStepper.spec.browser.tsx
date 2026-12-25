// Components
import { VStepper } from '..'
import { VIcon } from '@/components/VIcon'

// Directives
import vTooltip from '@/directives/tooltip'

// Utilities
import { render, screen, userEvent } from '@test'
import { defineComponent, shallowRef } from 'vue'

const TooltipIcon = defineComponent({
  directives: { vTooltip: vTooltip as any },

  setup () {
    return () => (
      <VIcon
        v-tooltip="'Title tooltip'"
        data-testid="title-tooltip"
        icon="$info"
      />
    )
  },
})

describe('VStepper', () => {
  it('should allow title tooltips without making the item editable', async () => {
    const model = shallowRef(1)

    render(() => (
      <VStepper
        v-model={ model.value }
        hideActions
        items={[
          { title: 'Step 1', value: 1 },
          { title: 'Step 2', value: 2 },
        ]}
      >
        {{
          title: ({ step }) => step === 1 ? (
            <>
              <span>Step 1</span>
              <TooltipIcon />
            </>
          ) : <span>Step 2</span>,
        }}
      </VStepper>
    ))

    await userEvent.hover(screen.getByTestId('title-tooltip'))

    await expect.poll(() => screen.queryByCSS('.v-tooltip .v-overlay__content')).toBeVisible()

    const title = screen.getByText('Step 1').closest('button')!

    expect(getComputedStyle(title).cursor).toBe('default')
    expect(title).toHaveAttribute('tabindex', '-1')
    expect(title).toHaveAttribute('aria-disabled', 'true')

    await userEvent.click(screen.getByText('Step 2'), { force: true })

    expect(model.value).toBe(1)
  })

  it('should expose the current step to assistive technology', async () => {
    const model = shallowRef(1)
    render(() => (
      <VStepper v-model={ model.value } editable hideActions items={['Step 1', 'Step 2', 'Step 3']} />
    ))

    const items = screen.getAllByCSS('.v-stepper-item')
    const current = () => items.map(item => item.getAttribute('aria-current'))
    expect(current()).toEqual(['step', null, null])

    await userEvent.click(items[1])
    expect(current()).toEqual([null, 'step', null])
  })

  it('should keep disabled items disabled', () => {
    render(() => (
      <VStepper
        editable
        hideActions
        items={[
          { title: 'Step 1', value: 1 },
          { title: 'Disabled step', value: 2, props: { disabled: true } },
        ]}
      />
    ))

    const item = screen.getByText('Disabled step').closest('button')!

    expect(item).toBeDisabled()
    expect(getComputedStyle(item).pointerEvents).toBe('none')
  })
})
