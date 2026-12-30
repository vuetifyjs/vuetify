// Components
import { VFileUpload } from '../VFileUpload'

// Utilities
import { render, screen } from '@test'

describe('VFileUploadItem', () => {
  it.each([false, true])('should name each remove button after its file, insetFileList=%s', insetFileList => {
    const files = [new File(['1'], 'first.txt'), new File(['2'], 'second.txt')]
    render(() => <VFileUpload modelValue={ files } clearable insetFileList={ insetFileList } multiple />)

    expect(screen.getByRole('button', { name: 'Clear first.txt' })).toBeVisible()
    expect(screen.getByRole('button', { name: 'Clear second.txt' })).toBeVisible()
  })
})
