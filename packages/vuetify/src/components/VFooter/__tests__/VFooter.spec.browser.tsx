// Components
import { VFooter } from '..'
import { VLayout } from '@/components/VLayout'
import { VMain } from '@/components/VMain'

// Utilities
import { commands, render, screen } from '@test'
import { nextTick, shallowRef } from 'vue'

describe('VFooter', () => {
  it('should reserve layout space equal to its rendered height', async () => {
    render(() => (
      <VLayout style="height: 400px">
        <VMain>Content</VMain>
        <VFooter app>Footer</VFooter>
      </VLayout>
    ))

    const footer = screen.getByCSS('.v-footer')
    const main = screen.getByCSS('.v-main')

    await commands.waitStable('.v-footer')

    const rendered = footer.getBoundingClientRect().height
    expect(rendered).toBeGreaterThan(0)
    expect(parseFloat(getComputedStyle(main).paddingBottom)).toBe(rendered)
  })

  // https://github.com/vuetifyjs/vuetify/issues/20398
  it('should reserve layout space again when app is turned off and on', async () => {
    const app = shallowRef(true)
    render(() => (
      <VLayout style="height: 400px">
        <VMain>Content</VMain>
        <VFooter app={ app.value }>Footer</VFooter>
      </VLayout>
    ))

    const main = screen.getByCSS('.v-main')
    await commands.waitStable('.v-footer')
    const padding = parseFloat(getComputedStyle(main).paddingBottom)
    expect(padding).toBeGreaterThan(0)

    app.value = false
    await nextTick()
    await commands.waitStable('.v-main')
    expect(parseFloat(getComputedStyle(main).paddingBottom)).toBe(0)

    app.value = true
    await nextTick()
    await commands.waitStable('.v-main')
    expect(parseFloat(getComputedStyle(main).paddingBottom)).toBe(padding)
  })

  it('should not need a layout when app is not set', () => {
    render(() => <VFooter>Footer</VFooter>)

    expect(screen.getByCSS('.v-footer')).toBeVisible()
  })
})
