// Components
import { VPullToRefresh } from '../VPullToRefresh'

// Utilities
import { render, screen } from '@test'
import { nextTick, ref } from 'vue'

describe('VPullToRefresh', () => {
  function pull (el: Element, distance: number) {
    el.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, clientY: 0 }))
    el.dispatchEvent(new MouseEvent('mousemove', { bubbles: true, clientY: distance }))
    el.dispatchEvent(new MouseEvent('mouseup', { bubbles: true, clientY: distance }))
  }

  it('should refresh when content becomes scrollable after mount', async () => {
    const onLoad = vi.fn()
    const height = ref(100)

    render(() => (
      <div style="height: 200px; overflow-y: auto">
        <VPullToRefresh onLoad={ onLoad }>
          <div style={{ height: `${height.value}px` }} />
        </VPullToRefresh>
      </div>
    ))

    height.value = 1000
    await nextTick()

    pull(screen.getByCSS('.v-pull-to-refresh'), 100)
    expect(onLoad).toHaveBeenCalledTimes(1)
  })

  it('should restore the inline overflow of scroll parents', async () => {
    render(() => (
      <div data-testid="parent" style="height: 200px; overflow-y: scroll">
        <VPullToRefresh onLoad={ ({ done }) => done() }>
          <div style="height: 1000px" />
        </VPullToRefresh>
      </div>
    ))

    const parent = screen.getByTestId('parent')
    const el = screen.getByCSS('.v-pull-to-refresh')

    el.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, clientY: 0 }))
    el.dispatchEvent(new MouseEvent('mousemove', { bubbles: true, clientY: 100 }))
    await nextTick()
    expect(parent.style.overflow).toBe('hidden')

    el.dispatchEvent(new MouseEvent('mouseup', { bubbles: true, clientY: 100 }))
    await nextTick()
    expect(parent.style.overflow).toBe('')
    expect(parent.style.overflowY).toBe('scroll')
  })

  it('should not refresh while an inner scroller is scrolled down', async () => {
    const onLoad = vi.fn()

    render(() => (
      <VPullToRefresh onLoad={ onLoad }>
        <div data-testid="inner" style="height: 200px; overflow-y: auto">
          <div data-testid="row" style="height: 1000px" />
        </div>
      </VPullToRefresh>
    ))

    screen.getByTestId('inner').scrollTop = 300
    pull(screen.getByTestId('row'), 100)
    expect(onLoad).not.toHaveBeenCalled()
  })

  it('should restore the inline overflow when unmounted mid-pull', async () => {
    const show = ref(true)

    render(() => (
      <div data-testid="parent" style="height: 200px; overflow-y: auto">
        { show.value && (
          <VPullToRefresh>
            <div style="height: 1000px" />
          </VPullToRefresh>
        )}
      </div>
    ))

    const el = screen.getByCSS('.v-pull-to-refresh')
    el.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, clientY: 0 }))
    el.dispatchEvent(new MouseEvent('mousemove', { bubbles: true, clientY: 100 }))
    await nextTick()

    show.value = false
    await nextTick()
    expect(screen.getByTestId('parent').style.overflow).toBe('')
  })
})
