// Components
import { VSlideGroup, VSlideGroupItem } from '..'
import { VLocaleProvider } from '@/components/VLocaleProvider'

// Utilities
import { commands, page, render, screen, userEvent } from '@test'
import { ref } from 'vue'

// 196px of visible container (300 minus both 52px affixes) fits 2.8 items, so paging by a
// full container lands mid-item and leaves some items clipped on every page.
const ITEM_COUNT = 10
const CONTAINER_SIZE = 196

function renderGroup (props: Record<string, unknown> = {}, rtl = false) {
  const group = ref<VSlideGroup>()

  render(() => (
    <VLocaleProvider rtl={ rtl }>
      <VSlideGroup ref={ group } showArrows="always" style="width: 300px" { ...props }>
        { Array.from({ length: ITEM_COUNT }, (_, i) => (
          <VSlideGroupItem key={ i } value={ i }>
            <div style="width: 70px; height: 40px">{ i }</div>
          </VSlideGroupItem>
        ))}
      </VSlideGroup>
    </VLocaleProvider>
  ))

  return group
}

function container () {
  return screen.getByCSS('.v-slide-group__container')
}

function items () {
  return Array.from(screen.getByCSS('.v-slide-group__content').children as HTMLCollectionOf<HTMLElement>)
}

function fullyVisibleItems () {
  const bounds = container().getBoundingClientRect()

  return items().flatMap((el, i) => {
    const rect = el.getBoundingClientRect()

    return rect.left >= bounds.left - 1 && rect.right <= bounds.right + 1 ? [i] : []
  })
}

// Where the browser can come to rest, straight from scroll-snap-align.
function snapPositions (align: 'start' | 'center' | 'end') {
  return items().map(el => {
    if (align === 'end') return el.offsetLeft + el.offsetWidth - CONTAINER_SIZE
    if (align === 'center') return el.offsetLeft + (el.offsetWidth - CONTAINER_SIZE) / 2

    return el.offsetLeft
  })
}

function isDisabled (affix: 'prev' | 'next') {
  return screen.getByCSS(`.v-slide-group__${affix}`).classList.contains(`v-slide-group__${affix}--disabled`)
}

// Animating and snapping both move the container, so wait for it to hold still rather than for a
// duration. Reduced motion would skip the animation to its end frame, long before goTo finishes.
async function settled () {
  let previous = NaN
  let quiet = 0

  await expect.poll(() => {
    quiet = container().scrollLeft === previous ? quiet + 1 : 0
    previous = container().scrollLeft

    return quiet
  }, { interval: 30, timeout: 2000 }).toBeGreaterThan(3)

  return container().scrollLeft
}

async function ready () {
  await expect.poll(() => isDisabled('next')).toBe(false)
  await settled()
}

async function move (affix: 'prev' | 'next') {
  const seen = new Set(fullyVisibleItems())

  for (let i = 0; i < ITEM_COUNT && !isDisabled(affix); i++) {
    await userEvent.click(screen.getByCSS(`.v-slide-group__${affix}`))
    await settled()
    fullyVisibleItems().forEach(i => seen.add(i))
  }

  return seen
}

describe('VSlideGroup', () => {
  beforeEach(() => commands.setReduceMotionDisabled())

  afterEach(() => commands.setReduceMotionEnabled())

  it.each([false, true])('should show every item in full while paging with scroll-snap (rtl: %s)', async rtl => {
    renderGroup({ scrollSnap: 'start' }, rtl)
    await ready()

    await expect(move('next')).resolves.toHaveLength(ITEM_COUNT)
    await expect(move('prev')).resolves.toHaveLength(ITEM_COUNT)
  })

  it.each(['start', 'center', 'end'] as const)('should rest on a snap position when selecting with scroll-snap %s', async align => {
    render(() => (
      <VSlideGroup showArrows="always" scrollSnap={ align } style="width: 300px">
        { Array.from({ length: ITEM_COUNT }, (_, i) => (
          <VSlideGroupItem key={ i } value={ i }>
            { ({ toggle }: any) => (
              <div data-testid={ `item-${i}` } style="width: 70px; height: 40px" onClick={ toggle }>{ i }</div>
            )}
          </VSlideGroupItem>
        ))}
      </VSlideGroup>
    ))
    await ready()

    // Item 2 straddles the right edge of the container, so selecting it has to scroll.
    await userEvent.click(screen.getByTestId('item-2'))
    const landed = await settled()

    // Landing anywhere else would leave the browser a snap position to pull the container to.
    expect(snapPositions(align).map(Math.round)).toContain(Math.round(landed))
    expect(fullyVisibleItems()).toContain(2)
  })

  it.each([false, true])('should slide by a distance override (rtl: %s)', async rtl => {
    const group = renderGroup({}, rtl)
    await ready()

    group.value!.slide({ by: '50%' })
    await expect(settled()).resolves.toBe(rtl ? -98 : 98)

    group.value!.slide({ by: -50 })
    await expect(settled()).resolves.toBe(rtl ? -48 : 48)
  })

  it.each([false, true])('should snap a distance override and an index to items (rtl: %s)', async rtl => {
    const group = renderGroup({ scrollSnap: 'start' }, rtl)
    await ready()

    group.value!.slide({ by: 100 })
    await expect(settled()).resolves.toBe(rtl ? -70 : 70)

    group.value!.slide({ index: 7 })
    await expect(settled()).resolves.toBe(rtl ? -420 : 420)
    expect(fullyVisibleItems()).toContain(7)
  })

  it.each([false, true])('should snap within padding (rtl: %s)', async rtl => {
    render(() => <style>{ '.v-slide-group__container { scroll-snap-type: none !important }' }</style>)
    const group = renderGroup({ scrollSnap: 'start', padding: 20 }, rtl)
    await ready()

    group.value!.slide({ index: 7 })
    await expect(settled()).resolves.toBe(rtl ? -420 : 420)
  })

  it('should disable each affix at its end of the group', async () => {
    renderGroup()
    await ready()

    expect(isDisabled('prev')).toBe(true)

    await move('next')

    expect(isDisabled('next')).toBe(true)
    expect(isDisabled('prev')).toBe(false)
  })

  it('should skip disabled items when moving focus', async () => {
    render(() => (
      <VSlideGroup>
        { Array.from({ length: 5 }, (_, i) => (
          <VSlideGroupItem key={ i } value={ i }>
            <button data-testid={ `item-${i}` } disabled={ i === 2 || i === 3 }>{ i }</button>
          </VSlideGroupItem>
        ))}
      </VSlideGroup>
    ))

    screen.getByTestId('item-0').focus()
    await userEvent.keyboard('{ArrowRight}{ArrowRight}')

    expect(screen.getByTestId('item-4')).toHaveFocus()

    await userEvent.keyboard('{ArrowLeft}')

    expect(screen.getByTestId('item-1')).toHaveFocus()
  })

  it('should page by the visible area in rtl without scroll-snap', async () => {
    renderGroup({}, true)
    await ready()

    await userEvent.click(screen.getByCSS('.v-slide-group__next'))

    // Rtl scrolls away from zero, one container width per click.
    await expect(settled()).resolves.toBe(-CONTAINER_SIZE)
  })

  it.each(['50%', '150px', 98])('should page by scroll-distance %s', async distance => {
    renderGroup({ scrollDistance: distance })
    await ready()

    await userEvent.click(screen.getByCSS('.v-slide-group__next'))

    // Half the 196px container, or the pixel count with and without a unit.
    await expect(settled()).resolves.toBe(distance === '150px' ? 150 : 98)
  })

  it('should apply selectedClass and toggle selection on click', async () => {
    render(() => (
      <VSlideGroup selectedClass="bg-primary">
        { Array.from({ length: 6 }, (_, i) => (
          <VSlideGroupItem key={ i } value={ i }>
            { ({ selectedClass, toggle }: any) => (
              <div data-testid={ `item-${i}` } class={ selectedClass } onClick={ toggle }>{ i }</div>
            )}
          </VSlideGroupItem>
        ))}
      </VSlideGroup>
    ))

    await userEvent.click(screen.getByTestId('item-0'))
    expect(screen.getByTestId('item-0')).toHaveClass('bg-primary')

    await userEvent.click(screen.getByTestId('item-3'))
    expect(screen.getByTestId('item-3')).toHaveClass('bg-primary')
    expect(screen.getByTestId('item-0')).not.toHaveClass('bg-primary')
  })

  it('should show arrows on desktop only when showArrows is "desktop"', async () => {
    render(() => (
      <VSlideGroup showArrows="desktop" style="width: 300px">
        { Array.from({ length: 6 }, (_, i) => (
          <VSlideGroupItem key={ i }>
            <div style="width: 70px; height: 40px">{ i }</div>
          </VSlideGroupItem>
        ))}
      </VSlideGroup>
    ), null, { display: { mobileBreakpoint: 'sm' } })

    await page.viewport(500, 600)
    await expect.poll(() => screen.queryByCSS('.v-slide-group__prev')).toBeNull()

    await page.viewport(800, 600)
    await expect.poll(() => screen.queryByCSS('.v-slide-group__prev')).not.toBeNull()
  })

  it('should show arrows on mobile only when showArrows is "mobile"', async () => {
    await page.viewport(800, 600)

    render(() => (
      <VSlideGroup showArrows="mobile" style="width: 300px">
        { Array.from({ length: 3 }, (_, i) => (
          <VSlideGroupItem key={ i }>
            <div style="width: 70px; height: 40px">{ i }</div>
          </VSlideGroupItem>
        ))}
      </VSlideGroup>
    ), null, { display: { mobileBreakpoint: 'sm' } })

    await expect.poll(() => screen.queryByCSS('.v-slide-group__prev')).toBeNull()

    await page.viewport(500, 400)
    await expect.poll(() => screen.queryByCSS('.v-slide-group__prev')).not.toBeNull()
  })

  it('should show arrows only when content overflows the container', async () => {
    await page.viewport(800, 200)

    render(() => (
      <VSlideGroup showArrows>
        { Array.from({ length: 6 }, (_, i) => (
          <VSlideGroupItem key={ i }>
            <div style="width: 70px; height: 40px">{ i }</div>
          </VSlideGroupItem>
        ))}
      </VSlideGroup>
    ))

    await expect.poll(() => screen.queryByCSS('.v-slide-group__prev')).toBeNull()

    await page.viewport(400, 200)
    await expect.poll(() => screen.queryByCSS('.v-slide-group__prev')).not.toBeNull()
  })

  // https://github.com/vuetifyjs/vuetify/issues/21340
  it('should hide arrows when the content fits again without them', async () => {
    await page.viewport(420, 200)
    const count = ref(5)

    render(() => (
      <VSlideGroup showArrows>
        { Array.from({ length: count.value }, (_, i) => (
          <VSlideGroupItem key={ i }>
            <div style="width: 70px; height: 40px">{ i }</div>
          </VSlideGroupItem>
        ))}
      </VSlideGroup>
    ))

    await expect.poll(() => screen.queryByCSS('.v-slide-group__prev')).toBeNull()

    count.value = 8
    await expect.poll(() => screen.queryByCSS('.v-slide-group__prev')).not.toBeNull()

    // 350px fit in the group, but not in what is left of it next to both arrows
    count.value = 5
    await expect.poll(() => screen.queryByCSS('.v-slide-group__prev')).toBeNull()
  })

  it('should scroll the initially selected item into view', async () => {
    renderGroup({ modelValue: 7 })
    await ready()

    expect(fullyVisibleItems()).toContain(7)
  })

  it('should update visibility after a native scroll', async () => {
    renderGroup()
    await ready()

    container().scrollLeft = 450
    await settled()

    expect(fullyVisibleItems()).not.toContain(1)
    expect(fullyVisibleItems()).toContain(7)
  })

  it.each([false, true])('should snap to the next item on mouse drag without clicking it (rtl: %s)', async rtl => {
    const onClick = vi.fn()
    renderGroup({ draggable: true, scrollSnap: 'start', onClick }, rtl)
    await ready()

    const { top, left, right } = container().getBoundingClientRect()
    const [from, to] = rtl ? [left + 20, left + 50] : [right - 20, right - 50]
    await commands.mouseDrag([from, top + 20], [(from + to) / 2, top + 20], [to, top + 20])

    expect(Math.abs(await settled())).toBe(items()[0].offsetWidth)
    expect(onClick).not.toHaveBeenCalled()
  })

  it.each(['start', 'end'] as const)('should stay at the edge after dragging past it (scroll-snap: %s)', async scrollSnap => {
    renderGroup({ draggable: true, scrollSnap })
    await ready()

    const edge = scrollSnap === 'start' ? 0 : container().scrollWidth - CONTAINER_SIZE
    container().scrollLeft = edge
    await settled()

    const { top, left, right } = container().getBoundingClientRect()
    const [from, to] = scrollSnap === 'start' ? [left + 20, left + 80] : [right - 20, right - 80]
    await commands.mouseDrag([from, top + 20], [(from + to) / 2, top + 20], [to, top + 20])

    const positions = new Set<number>()
    await expect.poll(() => {
      positions.add(container().scrollLeft)
      return container().style.scrollSnapType
    }, { interval: 10 }).toBe('')
    positions.add(await settled())

    expect([...positions]).toEqual([edge])
  })
})
