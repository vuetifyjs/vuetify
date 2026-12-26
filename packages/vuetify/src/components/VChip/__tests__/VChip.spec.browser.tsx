import { VChip } from '../VChip'

// Components
import { VChipGroup } from '@/components/VChipGroup'

// Utilities
import { render, screen, userEvent } from '@test'
import { nextTick, shallowRef } from 'vue'

describe('VChip', () => {
  it('should emit events when closed', async () => {
    const close = vi.fn()
    const update = vi.fn()

    render(() => (
      <VChip
        closable
        onUpdate:modelValue={ update }
        onClick:close={ close }
        text="Chip"
      />
    ))

    await userEvent.click(screen.getByTestId('close-chip'))
    expect(close).toHaveBeenCalledTimes(1)
    expect(update).toHaveBeenCalledTimes(1)
  })

  it.each([
    ['Enter', '{Enter}'],
    ['Space', ' '],
  ])('should close a clickable chip with %s on the close button', async (_, key) => {
    const click = vi.fn()
    const close = vi.fn()

    render(() => (
      <VChip closable link onClick={ click } onClick:close={ close } text="Chip" />
    ))

    const chip = screen.getByCSS('.v-chip')
    chip.focus()
    await userEvent.keyboard(key)
    expect(click).toHaveBeenCalledTimes(1)

    screen.getByTestId('close-chip').focus()
    await userEvent.keyboard(key)
    expect(close).toHaveBeenCalledTimes(1)
    expect(click).toHaveBeenCalledTimes(1)
    expect(chip).not.toBeInTheDocument()
  })

  it('should have aria-label', async () => {
    const closeLabel = shallowRef<string | undefined>('Foo')

    render(() => (
      <VChip
        closable
        closeLabel={ closeLabel.value }
        text="Chip"
      />
    ))

    const button = screen.getByTestId('close-chip')

    expect(button).toHaveAttribute('aria-label', 'Foo')

    closeLabel.value = 'Bar'
    await nextTick()
    expect(button).toHaveAttribute('aria-label', 'Bar')

    closeLabel.value = undefined
    await nextTick()
    expect(button).toHaveAttribute('aria-label', 'Close')
  })

  it('should keep selecting the remaining chips after a closed chip is removed from a group', async () => {
    const items = shallowRef(['one', 'two', 'three'])
    const model = shallowRef<string>()

    render(() => (
      <VChipGroup v-model={ model.value }>
        { items.value.map(item => (
          <VChip key={ item } value={ item } text={ item } closable />
        ))}
      </VChipGroup>
    ))

    await userEvent.click(screen.getAllByTestId('close-chip')[0])
    items.value = ['two', 'three']
    await nextTick()

    await userEvent.click(screen.getByText('three'))
    expect(model.value).toBe('three')
  })
})
