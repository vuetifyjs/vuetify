// Components
import { VSnackbarQueue } from '../VSnackbarQueue'

// Utilities
import { render, screen } from '@test'
import { ref } from 'vue'

// Tests
describe('VSnackbarQueue', () => {
  it('should collapse items added at the same time', async () => {
    const messages = ref<string[]>([])
    render(() => (
      <VSnackbarQueue v-model={ messages.value } collapsed totalVisible={ 2 } />
    ))

    messages.value.push('First', 'Second')

    await expect.poll(() => screen.queryAllByCSS('.v-snackbar--collapsed')).toHaveLength(1)

    const front = screen.getByCSS('.v-snackbar:not(.v-snackbar--collapsed)')
    const collapsed = screen.getByCSS('.v-snackbar--collapsed')
    const frontWrapper = front.querySelector<HTMLElement>('.v-snackbar__wrapper')!

    await expect.poll(() => front.style.getPropertyValue('--v-snackbar-offset')).toBe('0px')
    await expect.poll(() => collapsed.style.getPropertyValue('--v-snackbar-collapsed-width')).toBe(`${frontWrapper.offsetWidth}px`)
  })
})
