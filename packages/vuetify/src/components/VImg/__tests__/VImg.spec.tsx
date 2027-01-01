// Components
import { VImg } from '..'

// Utilities
import { render } from '@test'
import { renderToString } from '@vue/server-renderer'
import { createSSRApp, defineComponent, nextTick, Suspense } from 'vue'
import { createVuetify } from '@/framework'

describe('VImg', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it.each([
    { timing: 'before', waitForLoad: () => nextTick() },
    { timing: 'after', waitForLoad: () => vi.runOnlyPendingTimersAsync() },
  ])('should accept a zero-width SVG that loads $timing the completion check', async ({ waitForLoad }) => {
    const onLoad = vi.fn()
    const onError = vi.fn()
    const { container } = render(() => (
      <VImg eager src="icon.svg" transition={ false } onLoad={ onLoad } onError={ onError } />
    ))
    const image = container.querySelector('img')!
    Object.defineProperty(image, 'complete', { value: true })
    await nextTick()

    await waitForLoad()
    image.dispatchEvent(new Event('load'))
    await vi.runOnlyPendingTimersAsync()

    expect(onError).not.toHaveBeenCalled()
    expect(onLoad).toHaveBeenCalledExactlyOnceWith('icon.svg')
    expect(image.style.display).not.toBe('none')
  })

  it('should keep a loaded image visible when a new source object reuses the URL', async () => {
    const { container, rerender } = render(VImg, {
      props: { src: { src: 'icon.svg', aspect: 1 }, transition: false },
    })
    const image = container.querySelector('img')!
    Object.defineProperties(image, {
      complete: { value: true },
      naturalWidth: { value: 32 },
    })
    image.dispatchEvent(new Event('load'))
    await vi.runOnlyPendingTimersAsync()

    await rerender({ src: { src: 'icon.svg', aspect: 2 } })
    await vi.runOnlyPendingTimersAsync()

    expect(image.style.display).not.toBe('none')
  })

  it('should wait for the native load when only the source set changes', async () => {
    const onLoad = vi.fn()
    const src = { src: 'icon.svg', srcset: 'small.svg 1x', aspect: 1 }
    const { container, rerender } = render(VImg, { props: { src, onLoad } })
    const image = container.querySelector('img')!
    Object.defineProperties(image, {
      complete: { value: true },
      naturalWidth: { value: 32 },
    })
    image.dispatchEvent(new Event('load'))
    await vi.runOnlyPendingTimersAsync()

    await rerender({ src: { ...src, srcset: 'large.svg 1x' } })
    await vi.runOnlyPendingTimersAsync()
    image.dispatchEvent(new Event('load'))

    expect(onLoad).toHaveBeenCalledTimes(2)
  })

  it.each([
    { width: 32, valid: true },
    { width: 0, valid: true },
    { width: 0, valid: false },
  ])('should restore a completed image during hydration ($width, $valid)', async ({ width, valid }) => {
    const onLoadstart = vi.fn()
    const onLoad = vi.fn()
    const onError = vi.fn()
    const App = () => (
      <VImg eager src="icon.svg" transition={ false } onLoadstart={ onLoadstart } onLoad={ onLoad } onError={ onError } />
    )
    const container = document.createElement('div')
    container.innerHTML = await renderToString(createSSRApp(App).use(createVuetify()))
    const image = container.querySelector('img')!
    Object.defineProperties(image, {
      complete: { value: true },
      naturalWidth: { value: width },
    })
    image.decode = () => valid ? Promise.resolve() : Promise.reject(new Error('Invalid image'))

    const app = createSSRApp(App).use(createVuetify())
    app.mount(container)
    await nextTick()
    await vi.runOnlyPendingTimersAsync()

    expect(onLoad).toHaveBeenCalledTimes(valid ? 1 : 0)
    expect(onError).toHaveBeenCalledTimes(valid ? 0 : 1)
    expect(onLoadstart).toHaveBeenCalledBefore(valid ? onLoad : onError)
    expect(image.style.display).toBe(valid ? '' : 'none')

    image.dispatchEvent(new Event(valid ? 'load' : 'error'))
    expect(valid ? onLoad : onError).toHaveBeenCalledTimes(2)
    app.unmount()
  })

  it('should recover an image loaded before hydration when Suspense delays its ref', async () => {
    let release!: () => void
    let hydrating = false
    const Pending = defineComponent({
      async setup () {
        if (hydrating) await new Promise<void>(resolve => release = resolve)
        return () => <div />
      },
    })
    const onLoad = vi.fn()
    const App = () => (
      <Suspense>
        <div>
          <VImg eager src="icon.svg" transition={ false } onLoad={ onLoad } />
          <Pending />
        </div>
      </Suspense>
    )
    const container = document.createElement('div')
    container.innerHTML = await renderToString(createSSRApp(App).use(createVuetify()))
    const image = container.querySelector('img')!
    Object.defineProperty(image, 'complete', { value: true })
    image.decode = () => Promise.resolve()
    hydrating = true
    const app = createSSRApp(App).use(createVuetify())
    app.mount(container)
    await nextTick()
    await vi.runOnlyPendingTimersAsync()
    release()
    await vi.runAllTimersAsync()

    expect(onLoad).toHaveBeenCalledExactlyOnceWith('icon.svg')
    app.unmount()
  })
})
