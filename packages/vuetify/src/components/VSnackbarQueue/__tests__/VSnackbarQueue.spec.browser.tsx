// Components
import { VSnackbarQueue } from '../VSnackbarQueue'

// Utilities
import { render, screen } from '@test'
import { ref } from 'vue'

// Tests
describe('VSnackbarQueue', () => {
  it('should stack items added in the same tick behind the newest one', async () => {
    const messages = ref<string[]>([])
    render(() => (
      <VSnackbarQueue v-model={ messages.value } collapsed totalVisible={ 2 } />
    ))

    messages.value.push('First', 'Second')

    const bottomOf = (text: string) => screen.getByText(text).getBoundingClientRect().bottom
    await expect.poll(() => bottomOf('Second') > bottomOf('First')).toBe(true)
  })
})
