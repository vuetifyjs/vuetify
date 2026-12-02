// Components
import { VDataTable } from '../VDataTable'

// Utilities
import { cdp } from 'vitest/browser'
import { createApp, nextTick, shallowRef } from 'vue'
import { createVuetify } from '@/framework'

describe('VDataTable', () => {
  it('should release a detached cell after replacing the table', async () => {
    const visit = shallowRef(1)
    const items = [{ name: 'Frozen Yogurt' }]
    const app = createApp({
      setup: () => () => <VDataTable key={ visit.value } items={ items } />,
    })
    const container = document.createElement('div')
    app.use(createVuetify())
    app.mount(container)

    const cell = new WeakRef(container.querySelector('td')!)
    visit.value++
    await nextTick()
    app.unmount()

    await expect.poll(async () => {
      await cdp().send('HeapProfiler.collectGarbage')
      return !!cell.deref()
    }, { timeout: 7000 }).toBe(false)
  })
})
