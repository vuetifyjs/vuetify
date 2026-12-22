// Components
import { VOverlay } from '../VOverlay'
import { VApp } from '@/components/VApp'
import { VLayout } from '@/components/VLayout'
import { VMain } from '@/components/VMain'
import { VNavigationDrawer } from '@/components/VNavigationDrawer'

// Utilities
import { commands, isClickable, render, screen, userEvent, wait } from '@test'
import { defineComponent, nextTick, ref, Suspense } from 'vue'

describe('VOverlay', () => {
  describe('CSS zoom', () => {
    const zoomLevels = [
      ['html', 0.8],
      ['html', 1.25],
      ['body', 0.8],
      ['body', 1.25],
    ] as const

    afterEach(() => {
      document.documentElement.style.zoom = ''
      document.body.style.zoom = ''
    })

    async function open (
      target: 'html' | 'body',
      zoom: number,
      location: 'top end' | 'top start',
      origin: 'bottom end' | 'bottom start'
    ) {
      const root = target === 'html' ? document.documentElement : document.body
      root.style.zoom = String(zoom)

      render(() => (
        <VOverlay locationStrategy="connected" location={ location } origin={ origin } transition={ false }>
          {{
            activator: ({ props }) => (
              <button { ...props } data-testid="activator" style="position: fixed; right: 32px; bottom: 32px; width: 48px; height: 48px;">
                Open
              </button>
            ),
            default: () => <div style="width: 160px; height: 100px;">Content</div>,
          }}
        </VOverlay>
      ))

      await userEvent.click(screen.getByTestId('activator'))
      await commands.waitStable('.v-overlay__content')

      return screen.getByCSS('.v-overlay__content').getBoundingClientRect()
    }

    it.each(zoomLevels)('should stay attached to the activator with %s zoom %s', async (target, zoom) => {
      const content = await open(target, zoom, 'top end', 'bottom end')
      const activator = screen.getByTestId('activator').getBoundingClientRect()

      expect(Math.abs(content.right - activator.right)).toBeLessThan(2)
      expect(Math.abs(content.bottom - activator.top)).toBeLessThan(2)
    })

    it.each(zoomLevels)('should stay inside the viewport with %s zoom %s', async (target, zoom) => {
      const content = await open(target, zoom, 'top start', 'bottom start')

      expect(content.right).toBeLessThanOrEqual(window.innerWidth)
    })
  })

  it.each(['fixed', 'static'])('should keep content above a %s activator attached while it resizes', async position => {
    const height = ref(100)
    render(() => (
      <div style={ position === 'static' ? 'padding-top: 400px' : undefined }>
        <VOverlay locationStrategy="connected" location="top" transition={ false }>
          {{
            activator: ({ props }) => (
              <button
                { ...props }
                data-testid="activator"
                style={ position === 'fixed' ? 'position: fixed; left: 100px; bottom: 32px' : undefined }
              >
                Open
              </button>
            ),
            default: () => <div style={{ width: '160px', height: `${height.value}px` }} />,
          }}
        </VOverlay>
      </div>
    ))

    await userEvent.click(screen.getByTestId('activator'))
    await commands.waitStable('.v-overlay__content')
    const activator = screen.getByTestId('activator').getBoundingClientRect()

    height.value = 200
    await nextTick()
    const content = screen.getByCSS('.v-overlay__content').getBoundingClientRect()

    expect(content.height).toBe(200)
    expect(Math.abs(content.bottom - activator.top)).toBeLessThan(2)
  })

  it('should keep contained content above the activator attached when the container grows', async () => {
    const rows = ref(1)
    render(() => (
      <section style="position: relative; padding-top: 300px">
        <VOverlay locationStrategy="connected" location="top" transition={ false } contained>
          {{
            activator: ({ props }) => <button { ...props } data-testid="activator">Open</button>,
            default: () => <div style="width: 160px; height: 100px" />,
          }}
        </VOverlay>
        { Array.from({ length: rows.value }, () => <div style="height: 60px" />) }
      </section>
    ))

    await userEvent.click(screen.getByTestId('activator'))
    await commands.waitStable('.v-overlay__content')
    const gap = () => screen.getByCSS('.v-overlay__content').getBoundingClientRect().bottom -
      screen.getByTestId('activator').getBoundingClientRect().top

    rows.value = 4
    await expect.poll(gap).toBeCloseTo(0, 0)
  })

  it('without activator', async () => {
    const model = ref(false)
    render(() => (
      <div data-testid="container">
        <VLayout>
          <VOverlay v-model={ model.value }>
            <div data-testid="content">Content</div>
          </VOverlay>
        </VLayout>
      </div>
    ))

    expect(screen.queryAllByTestId('content')).toHaveLength(0)
    model.value = true

    await commands.waitStable('.v-overlay__content')
    expect(screen.queryAllByTestId('content')).toHaveLength(1)

    await userEvent.click(screen.getByCSS('.v-overlay__scrim'))
    await expect.poll(() => screen.queryAllByTestId('content')).toHaveLength(0)
    expect(model.value).toBe(false)
  })

  it('should use activator', async () => {
    render(() => (
      <div data-testid="container">
        <VLayout>
          <VOverlay>
            {{
              activator: ({ props }) => <div { ...props } data-testid="activator">Click me</div>,
              default: () => <div data-testid="content">Content</div>,
            }}
          </VOverlay>
        </VLayout>
      </div>
    ))

    expect(screen.queryAllByTestId('content')).toHaveLength(0)

    await userEvent.click(screen.getByTestId('activator'))

    await commands.waitStable('.v-overlay__content')
    expect(screen.getByTestId('content')).toBeVisible()

    await userEvent.click(screen.getByCSS('.v-overlay__scrim'))

    await expect.poll(() => screen.queryAllByTestId('content')).toHaveLength(0)
  })

  it('should render overlay on top of layout', async () => {
    render(() => (
      <VApp>
        <VNavigationDrawer permanent class="bg-blue" data-testid="drawer" />
        <VMain>
          <div data-testid="container">
            <VOverlay>
              {{
                activator: ({ props }) => <div { ...props } data-testid="activator">Click me</div>,
                default: () => <div data-testid="content">Content</div>,
              }}
            </VOverlay>
          </div>
        </VMain>
      </VApp>
    ))

    expect(screen.queryAllByTestId('content')).toHaveLength(0)
    await expect(isClickable(screen.getByTestId('drawer'))).resolves.toBe(true)

    await userEvent.click(screen.getByTestId('activator'))

    await commands.waitStable('.v-overlay__content')
    expect(screen.getByTestId('content')).toBeVisible()

    await expect(isClickable(screen.getByTestId('drawer'))).resolves.toBe(false)

    await userEvent.click(screen.getByCSS('.v-overlay__scrim'))

    await expect.poll(() => screen.queryAllByTestId('content')).toHaveLength(0)
    expect(screen.getByTestId('drawer')).toBeVisible()
    await expect(isClickable(screen.getByTestId('drawer'))).resolves.toBe(true)
  })

  it('should render nested overlays', async () => {
    render(() => (
      <VApp>
        <div data-testid="container">
          <VOverlay>
            {{
              activator: ({ props }) => <div { ...props } data-testid="first-activator">Click me</div>,
              default: () => (
                <div data-testid="first-content">
                  <VOverlay>
                    {{
                      activator: ({ props }) => <div { ...props } data-testid="second-activator">Click me nested</div>,
                      default: () => <div data-testid="second-content">Content</div>,
                    }}
                  </VOverlay>
                </div>
              ),
            }}
          </VOverlay>
        </div>
      </VApp>
    ))

    expect(screen.queryAllByTestId('first-content')).toHaveLength(0)

    await userEvent.click(screen.getByTestId('first-activator'))

    await commands.waitStable('.v-overlay__content')
    expect(screen.getByTestId('first-content')).toBeVisible()

    expect(screen.queryAllByTestId('second-content')).toHaveLength(0)

    await userEvent.click(screen.getByTestId('second-activator'))

    await commands.waitStable('.v-overlay__content')
    expect(screen.getByTestId('second-content')).toBeVisible()

    await expect(isClickable(screen.getByTestId('first-activator'))).resolves.toBe(false)

    await userEvent.click(screen.getAllByCSS('.v-overlay__scrim').at(-1)!)

    await expect.poll(() => screen.queryAllByTestId('second-content')).toHaveLength(0)
    expect(screen.getByTestId('first-content')).toBeVisible()
    await expect(isClickable(screen.getByTestId('first-activator'))).resolves.toBe(false)

    await userEvent.click(screen.getByCSS('.v-overlay__scrim'))

    await expect.poll(() => screen.queryAllByTestId('first-content')).toHaveLength(0)
    await expect(isClickable(screen.getByTestId('first-activator'))).resolves.toBe(true)
  })

  it('should respect zIndex of nested overlays above the stack', async () => {
    render(() => (
      <VOverlay modelValue zIndex={ 900 } data-testid="first">
        <VOverlay modelValue data-testid="second">
          <VOverlay modelValue zIndex={ 100 } data-testid="third">
            <div data-testid="content">Content</div>
          </VOverlay>
        </VOverlay>
      </VOverlay>
    ))

    await expect.poll(() => screen.queryAllByTestId('content')).toHaveLength(1)

    expect(screen.getByTestId('first').style.zIndex).toBe('900')
    expect(screen.getByTestId('second').style.zIndex).toBe('2000')
    expect(screen.getByTestId('third').style.zIndex).toBe('2010')
  })

  it('should not raise zIndex above passive overlays', async () => {
    const menu = ref(false)
    render(() => (
      <>
        <VOverlay modelValue _passive data-testid="snackbar" />
        <VOverlay v-model={ menu.value } zIndex={ 900 } data-testid="menu" />
      </>
    ))

    await expect.poll(() => screen.queryAllByTestId('snackbar')).toHaveLength(1)
    menu.value = true
    await expect.poll(() => screen.queryAllByTestId('menu')).toHaveLength(1)

    expect(screen.getByTestId('snackbar').style.zIndex).toBe('2000')
    expect(screen.getByTestId('menu').style.zIndex).toBe('900')
  })

  it('should stack overlays above their passive parent', async () => {
    const dialog = ref(true)
    const tooltip = ref(false)
    render(() => (
      <>
        <VOverlay v-model={ dialog.value } zIndex={ 2400 } data-testid="dialog" />
        <VOverlay modelValue _passive data-testid="snackbar">
          <VOverlay v-model={ tooltip.value } data-testid="tooltip" />
        </VOverlay>
      </>
    ))

    await expect.poll(() => screen.queryAllByTestId('snackbar')).toHaveLength(1)
    dialog.value = false
    tooltip.value = true
    await expect.poll(() => screen.queryAllByTestId('tooltip')).toHaveLength(1)

    expect(screen.getByTestId('snackbar').style.zIndex).toBe('2410')
    expect(screen.getByTestId('tooltip').style.zIndex).toBe('2420')
  })

  describe('scroll strategy', () => {
    afterEach(() => {
      document.documentElement.style.overflowY = ''
    })

    it('should block scroll once mounted inside a pending Suspense', async () => {
      document.documentElement.style.overflowY = 'scroll'

      let resolveChild!: () => void
      const childReady = new Promise<void>(resolve => resolveChild = resolve)
      const AsyncChild = defineComponent({
        name: 'AsyncChild',
        async setup () {
          await childReady
          return () => <div />
        },
      })

      render(() => (
        <Suspense>
          <div>
            <AsyncChild />
            <VOverlay modelValue>
              <div>Content</div>
            </VOverlay>
          </div>
        </Suspense>
      ))

      await wait()
      resolveChild()

      await expect.poll(() => document.documentElement.classList.contains('v-overlay-scroll-blocked')).toBe(true)
      expect(screen.getByCSS('.v-overlay')).toHaveClass('v-overlay--scroll-blocked')
    })

    it.each(['auto', 'scroll'])('should keep the page with overflow %s blocked until the last overlay closes', async overflow => {
      const root = document.documentElement
      root.style.overflowY = overflow

      const first = ref(false)
      const second = ref(false)
      render(() => (
        <div style="height: 300vh">
          <VOverlay v-model={ first.value } data-testid="first" />
          <VOverlay v-model={ second.value } data-testid="second" />
        </div>
      ))
      root.scrollTop = 100

      first.value = true
      await expect.poll(() => screen.queryByTestId('first')).toHaveClass('v-overlay--scroll-blocked')
      second.value = true
      await expect.poll(() => screen.queryByTestId('second')).toHaveClass('v-overlay--scroll-blocked')

      first.value = false
      await expect.poll(() => screen.queryByTestId('first')).toBeNull()
      expect(root).toHaveClass('v-overlay-scroll-blocked')
      expect(root.style.getPropertyValue('--v-body-scroll-y')).toBe('-100px')

      second.value = false
      await expect.poll(() => screen.queryByTestId('second')).toBeNull()
      expect(root).not.toHaveClass('v-overlay-scroll-blocked')
      expect(root.style.getPropertyValue('--v-body-scroll-y')).toBe('')
      expect(root.scrollTop).toBe(100)
    })

    it('should keep a shared container blocked until the last contained overlay closes', async () => {
      const first = ref(false)
      const second = ref(false)
      render(() => (
        <div data-testid="container" style="position: relative; height: 200px; overflow-y: auto">
          <div style="height: 1000px" />
          <VOverlay v-model={ first.value } contained data-testid="first" />
          <VOverlay v-model={ second.value } contained data-testid="second" />
        </div>
      ))
      const container = screen.getByTestId('container')
      container.scrollTop = 100

      first.value = true
      await expect.poll(() => container).toHaveClass('v-overlay-scroll-blocked')
      second.value = true
      await expect.poll(() => screen.queryByTestId('second')).toHaveClass('v-overlay--scroll-blocked')

      first.value = false
      await expect.poll(() => screen.queryByTestId('first')).toBeNull()
      expect(container).toHaveClass('v-overlay-scroll-blocked')
      expect(document.documentElement).not.toHaveClass('v-overlay-scroll-blocked')

      second.value = false
      await expect.poll(() => screen.queryByTestId('second')).toBeNull()
      expect(container).not.toHaveClass('v-overlay-scroll-blocked')
      expect(container.scrollTop).toBe(100)
    })
  })
})
