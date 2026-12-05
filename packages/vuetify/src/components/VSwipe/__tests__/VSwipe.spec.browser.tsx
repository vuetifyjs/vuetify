// Components
import { VSwipe } from '../VSwipe'
import { VLocaleProvider } from '@/components/VLocaleProvider'

// Utilities
import { commands, render, screen } from '@test'
import { shallowRef } from 'vue'

async function drag (distance: number) {
  const rect = screen.getByTestId('content').getBoundingClientRect()
  const x = rect.left + rect.width / 2
  const y = rect.top + rect.height / 2
  await commands.mouseDrag([x, y], [x + Math.sign(distance) * 10, y], [x + distance, y])
}

const slots = {
  start: () => <span>start</span>,
  end: () => <span>end</span>,
}

describe('VSwipe', () => {
  it('should emit the side after dismissing', async () => {
    const onSwipe = vi.fn()
    const onSwipeStart = vi.fn()

    render(() => (
      <VSwipe dismiss onSwipe={ onSwipe } { ...{ 'onSwipe:start': onSwipeStart } } v-slots={ slots }>
        <div data-testid="content" style="height: 48px">Item</div>
      </VSwipe>
    ))

    await drag(30)
    expect(onSwipe).not.toHaveBeenCalled()

    await drag(120)
    await expect.poll(() => onSwipe).toHaveBeenCalledExactlyOnceWith('start')
    expect(onSwipeStart).toHaveBeenCalledTimes(1)
  })

  it('should map a rightward drag to the end side in RTL', async () => {
    const onSwipe = vi.fn()

    render(() => (
      <VLocaleProvider rtl>
        <VSwipe startIcon="$complete" endIcon="$delete" onSwipe={ onSwipe }>
          <div data-testid="content" style="height: 48px">Item</div>
        </VSwipe>
      </VLocaleProvider>
    ))

    await drag(120)
    await expect.poll(() => onSwipe).toHaveBeenCalledExactlyOnceWith('end')
  })

  it('should open with reveal and close on a tap without passing the click through', async () => {
    const model = shallowRef<'start' | 'end' | null>(null)
    const onClick = vi.fn()

    render(() => (
      <VSwipe v-model={ model.value } reveal={ 100 } v-slots={ slots }>
        <div data-testid="content" style="height: 48px" onClick={ onClick }>Item</div>
      </VSwipe>
    ))

    await drag(-120)
    await expect.poll(() => model.value).toBe('end')

    screen.getByTestId('content').click()
    await expect.poll(() => model.value).toBeNull()
    expect(onClick).not.toHaveBeenCalled()
  })
})
