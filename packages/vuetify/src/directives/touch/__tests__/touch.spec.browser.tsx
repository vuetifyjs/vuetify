// Directives
import vTouch from '../'

// Utilities
import { commands, render } from '@test'
import { defineComponent, nextTick, shallowRef } from 'vue'

// Types
import type { PropType } from 'vue'
import type { TouchValue } from '../'

const TestComponent = defineComponent({
  directives: { vTouch },
  props: {
    value: Object as PropType<TouchValue>,
  },
  setup (props) {
    return () => (
      <div v-touch={ props.value } style="width: 200px; height: 200px; background: red;" />
    )
  },
})

describe('v-touch', () => {
  describe('calls directive handler', () => {
    it.each([
      ['down', [100, 140]],
      ['up', [100, 60]],
      ['left', [60, 100]],
      ['right', [140, 100]],
    ])('%s', async (name, to) => {
      const fn = vi.fn()
      const start = vi.fn()
      const move = vi.fn()
      const end = vi.fn()

      render(<TestComponent value={{ [name]: fn, start, move, end }} />)

      await commands.drag([100, 100], to)

      await expect.poll(() => fn).toHaveBeenCalledTimes(1)
      expect(start).toHaveBeenCalledTimes(1)
      expect(move).toHaveBeenCalledTimes(1)
      expect(end).toHaveBeenCalledTimes(1)
    })
  })

  describe('calls directive handler if not straight', () => {
    it.each([
      ['down', 'right', [115, 140]],
      ['up', 'left', [85, 60]],
      ['left', 'down', [60, 115]],
      ['right', 'up', [140, 85]],
    ])('%s', async (name, not, to) => {
      const fn = vi.fn()
      const nope = vi.fn()
      const start = vi.fn()
      const move = vi.fn()
      const end = vi.fn()

      render(<TestComponent value={{ [name]: fn, [not]: nope, start, move, end }} />)

      await commands.drag([100, 100], to)

      await expect.poll(() => fn).toHaveBeenCalledTimes(1)
      expect(nope).not.toHaveBeenCalled()
      expect(start).toHaveBeenCalledTimes(1)
      expect(move).toHaveBeenCalledTimes(1)
      expect(end).toHaveBeenCalledTimes(1)
    })
  })

  describe('does not call directive handlers if distance is too small', () => {
    it.each([
      ['down', [100, 115]],
      ['up', [100, 85]],
      ['left', [85, 100]],
      ['right', [115, 100]],
    ])('%s', async (name, to) => {
      const fn = vi.fn()
      const start = vi.fn()
      const move = vi.fn()
      const end = vi.fn()

      render(<TestComponent value={{ [name]: fn, start, move, end }} />)

      await commands.drag([100, 100], to)

      await expect.poll(() => end).toHaveBeenCalledTimes(1)
      expect(fn).not.toHaveBeenCalled()
      expect(start).toHaveBeenCalledTimes(1)
      expect(move).not.toHaveBeenCalled()
    })
  })

  it('removes parent listeners on unmount', async () => {
    const left = vi.fn()
    const onTouchend = vi.fn()
    const show = shallowRef(true)

    render(() => (
      <div style="width: 200px; height: 200px; background: red;" onTouchend={ onTouchend }>
        { show.value && <TestComponent value={{ left, parent: true }} /> }
      </div>
    ))

    show.value = false
    await nextTick()
    await commands.drag([150, 100], [60, 100])

    await expect.poll(() => onTouchend).toHaveBeenCalledTimes(1)
    expect(left).not.toHaveBeenCalled()
  })

  it('removes capture listeners when the value changes', async () => {
    const first = vi.fn()
    const second = vi.fn()
    const value = shallowRef<TouchValue>({ left: first, options: { capture: true } })

    render(() => <TestComponent value={ value.value } />)

    value.value = { left: second, options: { capture: true } }
    await nextTick()
    await commands.drag([150, 100], [60, 100])

    await expect.poll(() => second).toHaveBeenCalledTimes(1)
    expect(first).not.toHaveBeenCalled()
  })

  describe('ignores the axis a nested element scrolled', () => {
    const ScrollComponent = defineComponent({
      directives: { vTouch },
      props: {
        value: Object as PropType<TouchValue>,
      },
      setup (props) {
        return () => (
          <div v-touch={ props.value } style="width: 200px; height: 200px; background: red;">
            <div class="scroller" style="width: 200px; height: 100px; overflow: auto;">
              <div style="width: 600px; height: 50px;" />
            </div>
          </div>
        )
      },
    })

    function scrollOnMove () {
      const scroller = document.querySelector('.scroller')!
      scroller.addEventListener('touchmove', () => { scroller.scrollLeft = 50 })
    }

    it('suppresses the scrolled axis', async () => {
      const left = vi.fn()
      const end = vi.fn()

      render(<ScrollComponent value={{ left, end }} />)
      scrollOnMove()

      await commands.drag([150, 50], [60, 50])

      await expect.poll(() => end).toHaveBeenCalledTimes(1)
      expect(left).not.toHaveBeenCalled()
    })

    it('keeps the other axis', async () => {
      const up = vi.fn()

      render(<ScrollComponent value={{ up }} />)
      scrollOnMove()

      await commands.drag([150, 50], [150, 10])

      await expect.poll(() => up).toHaveBeenCalledTimes(1)
    })
  })
})
