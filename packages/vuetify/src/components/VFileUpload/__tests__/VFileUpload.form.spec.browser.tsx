// Components
import { VFileUpload } from '../VFileUpload'
import { VForm } from '@/components/VForm'

// Utilities
import { render, screen } from '@test'

describe('VFileUpload in VForm', () => {
  function input () {
    return screen.getByCSS('input[type="file"]')
  }

  it('should disable the file input in a disabled form', () => {
    render(() => <VForm disabled><VFileUpload /></VForm>)

    expect(input()).toBeDisabled()
  })

  it.each([
    ['form', () => <VForm readonly><VFileUpload /></VForm>],
    ['component', () => <VFileUpload readonly />],
  ])('should not open the file dialog when the %s is readonly', (_, component) => {
    render(component)

    expect(input()).toBeEnabled()
    const event = new MouseEvent('click', { bubbles: true, cancelable: true })
    input().dispatchEvent(event)
    expect(event.defaultPrevented).toBe(true)
  })
})
