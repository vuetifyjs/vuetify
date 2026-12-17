// Components
import { VPasswordInput } from '../VPasswordInput'

// Utilities
import { render, screen, userEvent } from '@test'

describe('VPasswordInput', () => {
  it('should mask the revealed password again on form submit', async () => {
    const { container } = render(() => (
      <form onSubmit={ (e: Event) => e.preventDefault() }>
        <VPasswordInput label="Password" modelValue="secret" />
      </form>
    ))
    const input = screen.getByLabelText('Password')
    const toggle = screen.getByRole('button', { name: 'Show password' })

    await userEvent.click(toggle)
    expect(input).toHaveAttribute('type', 'text')
    expect(toggle).toHaveAttribute('aria-pressed', 'true')

    container.querySelector('form')!.requestSubmit()
    await expect.poll(() => input.getAttribute('type')).toBe('password')
    expect(toggle).toHaveAttribute('aria-pressed', 'false')
  })
})
