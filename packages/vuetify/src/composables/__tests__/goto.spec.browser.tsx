// Utilities
import { render, screen, userEvent } from '@test'
import { defineComponent } from 'vue'
import { scrollTo, useGoTo } from '../goto'

const ComponentA = defineComponent({
  props: {
    target: String,
  },

  setup (props) {
    const goTo = useGoTo()

    function onClick () {
      return goTo(props.target!)
    }

    return () => (
      <button onClick={ onClick }>Click me</button>
    )
  },
})

const ComponentB = defineComponent({
  props: {
    target: String,
    container: String,
  },

  setup (props) {
    const goTo = useGoTo()

    function onClick () {
      return goTo.horizontal(props.target!, { container: props.container })
    }

    return () => (
      <button onClick={ onClick }>Click me</button>
    )
  },
})

describe('goto', () => {
  it('scrolls vertically', async () => {
    render(() => (
      <div>
        <ComponentA id="top" target="#bottom" />
        <div style="height: 2000px" />
        <ComponentA id="bottom" target="#top" />
      </div>
    ))

    const top = screen.getByCSS('#top')
    const bottom = screen.getByCSS('#bottom')

    await userEvent.click(top)
    await expect.poll(() => window.scrollY).toBeCloseTo(1260, -1)

    await userEvent.click(bottom)
    await expect.poll(() => window.scrollY).toBe(0)
  })

  it('scrolls horizontally', async () => {
    render(() => (
      <div>
        <ComponentB id="start" target="#end" />

        <ComponentB id="end" target="#start" style="margin-inline-start: 2000px;" />
      </div>
    ))

    const start = screen.getByCSS('#start')
    const end = screen.getByCSS('#end')

    await userEvent.click(start)
    await expect.poll(() => window.scrollX).toBeCloseTo(770, -1)

    expect('target is not reachable').not.toHaveBeenTipped()

    await userEvent.click(end)
    await expect.poll(() => window.scrollX).toBe(0)

    expect('target is not reachable').not.toHaveBeenTipped()
  })

  it('settles on the new edge when the scroll range shrinks mid-animation', async () => {
    render(() => (
      <div id="container" style="width: 200px; overflow: auto;">
        <div id="content" style="width: 2000px; height: 10px;" />
      </div>
    ))

    const container = screen.getByCSS('#container')
    const content = screen.getByCSS('#content')

    const scrolling = scrollTo(1800, { container, duration: 100 }, true)
    requestAnimationFrame(() => { content.style.width = '1000px' })

    await expect(scrolling).resolves.toBe(800)
    expect(container.scrollLeft).toBe(800)
    expect('target is not reachable').not.toHaveBeenTipped()
  })

  it('reaches the original target when the scroll range grows mid-animation', async () => {
    render(() => (
      <div id="container" style="width: 200px; overflow: auto;">
        <div id="content" style="width: 1000px; height: 10px;" />
      </div>
    ))

    const container = screen.getByCSS('#container')
    const content = screen.getByCSS('#content')

    const scrolling = scrollTo(1200, { container, duration: 100 }, true)
    requestAnimationFrame(() => { content.style.width = '2000px' })

    await expect(scrolling).resolves.toBe(1200)
    expect(container.scrollLeft).toBe(1200)
  })
})
