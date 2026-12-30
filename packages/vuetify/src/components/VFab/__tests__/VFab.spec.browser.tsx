// Components
import { VFab } from '..'
import { VLayout } from '@/components/VLayout'
import { VMain } from '@/components/VMain'

// Utilities
import { render, screen } from '@test'
import { nextTick, shallowRef } from 'vue'

describe('VFab', () => {
  // https://github.com/vuetifyjs/vuetify/issues/20398
  it('should not throw when app is turned off and on', async () => {
    const app = shallowRef(true)
    render(() => (
      <VLayout style="height: 400px">
        <VMain>Content</VMain>
        <VFab app={ app.value } icon="$plus" />
      </VLayout>
    ))

    app.value = false
    await nextTick()
    app.value = true
    await nextTick()

    expect(screen.getByCSS('.v-fab')).toHaveClass('v-fab--app')
  })

  it('should not need a layout when app is not set', () => {
    render(() => <VFab icon="$plus" />)

    expect(screen.getByCSS('.v-fab')).toBeVisible()
  })
})
