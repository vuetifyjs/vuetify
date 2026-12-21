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
