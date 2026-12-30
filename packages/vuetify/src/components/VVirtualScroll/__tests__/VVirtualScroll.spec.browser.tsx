// Components
import { VVirtualScroll } from '../VVirtualScroll'
import { VDefaultsProvider } from '@/components/VDefaultsProvider'

// Utilities
import { render, screen, scroll, waitIdle } from '@test'
import { nextTick, ref } from 'vue'
import { createRange } from '@/util'

type Item = { id: number, height: number }

describe('VVirtualScroll', () => {
  it('only renders visible items', async () => {
    const items = createRange(1000)

    render(() => (
      <VVirtualScroll height="400" items={ items } itemHeight="24">
        {{
          default: ({ index }) => (
            <div>{ index }</div>
          ),
        }}
      </VVirtualScroll>
    ))

    const elements = screen.getAllByCSS('.v-virtual-scroll__item')
    expect(elements.length).toBeGreaterThan(16) // 400/24=16.6
    expect(elements.length).toBeLessThan(50)
  })

  it('renders the given number of extra items beyond the viewport', async () => {
    const items = createRange(1000)
    const overscan = ref<number>()

    render(() => (
      <VVirtualScroll height="400" items={ items } itemHeight="24" overscan={ overscan.value }>
        {{
          default: ({ index }) => (
            <div style="height: 24px">{ index }</div>
          ),
        }}
      </VVirtualScroll>
    ))

    const scroller = screen.getByCSS('.v-virtual-scroll')
    await scroll({ top: 2400 }, scroller)
    await waitIdle()
    const initial = screen.getAllByCSS('.v-virtual-scroll__item').length

    overscan.value = 25
    await scroll({ top: 4800 }, scroller)
    await expect.poll(() => screen.getAllByCSS('.v-virtual-scroll__item').length).toBeGreaterThan(initial + 30)
  })

  it('recalculates visible items when they collapse without scroll', async () => {
    const collapsed = ref(false)

    render(() => (
      <VVirtualScroll height="400" items={ createRange(50) }>
        {{
          default: ({ index }) => (
            <div style={{ height: collapsed.value ? '12px' : '48px' }}>
              { index }
            </div>
          ),
        }}
      </VVirtualScroll>
    ))

    await waitIdle()
    await waitIdle()

    collapsed.value = true
    await nextTick()

    // the window has to grow to keep covering the viewport
    const container = screen.getByCSS('.v-virtual-scroll')

    await expect.poll(() => screen.getAllByCSS('.v-virtual-scroll__item').at(-1)!.getBoundingClientRect().bottom)
      .toBeGreaterThan(container.getBoundingClientRect().bottom - 1)
  })

  it('removes previous items when appending while pinned to the bottom', async () => {
    const items = ref(createRange(50))

    render(() => (
      <VVirtualScroll height="400" items={ items.value } itemHeight="24">
        {{
          default: ({ index }) => (
            <div style={{ height: '24px' }}>{ index }</div>
          ),
        }}
      </VVirtualScroll>
    ))

    const root = screen.getByCSS('.v-virtual-scroll')

    await waitIdle()
    root.scrollTop = root.scrollHeight
    await waitIdle()

    // simulate a log view adding 1 line at a time
    for (let i = 0; i < 50; i++) {
      items.value = [...items.value, items.value.length]
      await waitIdle()
      root.scrollTop = root.scrollHeight
      await waitIdle()
    }

    // The window must slide
    expect(screen.getAllByCSS('.v-virtual-scroll__item').length).toBeLessThan(50)
  })

  it('fits the initial window to the viewport in renderless mode', async () => {
    render(() => (
      <div style="position: relative; height: 400px; overflow: auto">
        <VVirtualScroll items={ createRange(200) } renderless>
          {{
            default: ({ item, itemRef }) => (
              <div ref={ itemRef } style="height: 40px">{ item }</div>
            ),
          }}
        </VVirtualScroll>
      </div>
    ))

    await expect.poll(() => screen.getAllByText(/^\d+$/).length).toBeLessThan(20)
  })

  it('measures the list offset from the scroller in renderless mode', async () => {
    const scroller = ref<VVirtualScroll>()

    render(() => (
      <div class="scroller" style="height: 400px; overflow: auto">
        <div style="height: 1000px" />
        <div style="position: relative">
          <VVirtualScroll ref={ scroller } items={ createRange(200) } overscan="2" renderless>
            {{
              default: ({ item, itemRef }) => (
                <div ref={ itemRef } style="height: 50px">{ item }</div>
              ),
            }}
          </VVirtualScroll>
        </div>
      </div>
    ))

    const root = screen.getByCSS('.scroller')
    await waitIdle()

    await scroll({ top: 2000 }, root)
    await expect.poll(() => screen.getByText('20').getBoundingClientRect().top)
      .toBeCloseTo(root.getBoundingClientRect().top, 0)

    scroller.value!.scrollToIndex(100, 'center')
    await expect.poll(() => root.scrollTop).toBe(5825)
  })

  describe.each([
    ['default', false, 'auto'],
    ['renderless', true, 'auto'],
    ['renderless without native scroll anchoring', true, 'none'],
  ] as const)('keeps visible items in place (%s)', (_, renderless, overflowAnchor) => {
    it.each([
      ['appending', (list: Item[]) => list.push({ id: 80, height: 40 })],
      ['prepending', (list: Item[]) => list.unshift(...[81, 82, 83].map(id => ({ id, height: 72 })))],
      ['removing from the start', (list: Item[]) => list.splice(0, 3)],
    ])('%s', async (__, mutate) => {
      const items = ref<Item[]>(createRange(80).map(id => ({ id, height: id >= 30 && id < 50 ? 160 : 40 })))

      render(() => renderless ? (
        <div class="scroller" style={{ position: 'relative', height: '400px', overflow: 'auto', overflowAnchor }}>
          <VVirtualScroll items={ items.value } itemKey="id" renderless>
            {{
              default: ({ item, itemRef }) => (
                <div ref={ itemRef } style={{ height: `${item.height}px` }}>{ item.id }</div>
              ),
            }}
          </VVirtualScroll>
        </div>
      ) : (
        <VVirtualScroll class="scroller" height="400" items={ items.value } itemKey="id">
          {{
            default: ({ item }) => (
              <div style={{ height: `${item.height}px` }}>{ item.id }</div>
            ),
          }}
        </VVirtualScroll>
      ))

      const root = screen.getByCSS('.scroller')
      for (let top = 300; top <= 2100; top += 300) {
        await scroll({ top }, root)
      }
      await waitIdle()

      const anchor = screen.getByText('36')
      const top = anchor.getBoundingClientRect().top

      mutate(items.value)
      await waitIdle()

      expect(anchor.isConnected).toBe(true)
      expect(anchor.getBoundingClientRect().top).toBeCloseTo(top, 0)
    })
  })

  it('reuses the same elements', async () => {
    const items = createRange(1000)

    const result = render(() => (
      <VVirtualScroll height="400" items={ items }>
        {{
          default: ({ item, index }) => (
            <div>{ index }</div>
          ),
        }}
      </VVirtualScroll>
    ))

    const root = screen.getByCSS('.v-virtual-scroll')

    await waitIdle()
    const el = await result.findByText(16)
    await scroll({ top: 400, behavior: 'smooth' }, root)
    await expect(result.findByText(16)).resolves.toBe(el)

    await scroll({ top: 800, behavior: 'smooth' }, root)
    await scroll({ top: 200, behavior: 'smooth' }, root)
    await expect(result.findByText(16)).resolves.not.toBe(el)
  })

  it('scrollToIndex reaches the last item after repeated appends', async () => {
    const items = ref([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16])
    const scroller = ref<VVirtualScroll>()

    render(() => (
      <VVirtualScroll
        ref={ scroller }
        height="100"
        itemHeight="25"
        items={ items.value }
      >
        {{
          default: ({ item }) => (
            <div style="height: 25px">{ item }</div>
          ),
        }}
      </VVirtualScroll>
    ))

    const root = screen.getByCSS('.v-virtual-scroll')

    await waitIdle()

    for (let i = 0; i < 4; i++) {
      items.value.push(items.value.length + 1)
      await nextTick()
      scroller.value!.scrollToIndex(items.value.length)
      await waitIdle()

      const last = String(items.value.at(-1))
      const maxScroll = root.scrollHeight - root.clientHeight

      // bug when scrollTop === maxScroll - 25 (one item short of the end)
      expect(root.scrollTop).toBeGreaterThanOrEqual(maxScroll - 1)

      await expect.poll(() => (
        screen.getAllByCSS('.v-virtual-scroll__item').map(el => el.textContent?.trim())
      )).toContain(last)

      const lastEl = screen.getAllByCSS('.v-virtual-scroll__item')
        .find(el => el.textContent?.trim() === last)!
      const rootBox = root.getBoundingClientRect()
      const itemBox = lastEl.getBoundingClientRect()
      // bug had last item sitting just below the fold (top === viewport bottom)
      expect(itemBox.top).toBeLessThan(rootBox.bottom)
      expect(itemBox.bottom).toBeLessThanOrEqual(rootBox.bottom + 1)
    }
  })

  it('keeps the measured item height when defaults change', async () => {
    const defaults = ref({})
    const scroller = ref<VVirtualScroll>()

    render(() => (
      <VDefaultsProvider defaults={ defaults.value }>
        <VVirtualScroll ref={ scroller } height="100" items={ createRange(50) }>
          {{
            default: ({ item }) => (
              <div style="height: 25px">{ item }</div>
            ),
          }}
        </VVirtualScroll>
      </VDefaultsProvider>
    ))

    const root = screen.getByCSS('.v-virtual-scroll')
    await waitIdle()

    defaults.value = {}
    await nextTick()
    scroller.value!.scrollToIndex(40)

    await expect.poll(() => root.scrollTop).toBeGreaterThan(900)
  })
})
