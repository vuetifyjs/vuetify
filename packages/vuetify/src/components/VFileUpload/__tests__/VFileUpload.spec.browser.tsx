// Components
import { VFileUpload } from '../VFileUpload'

// Utilities
import { render, screen, userEvent } from '@test'
import { ref } from 'vue'

describe('VFileUpload', () => {
  it.each(['{Enter}', ' '])('should remove a file from the inset list with "%s"', async key => {
    const browse = vi.spyOn(HTMLInputElement.prototype, 'click').mockImplementation(() => {})
    const files = ref([new File(['1'], 'first.txt'), new File(['2'], 'second.txt')])
    render(() => <VFileUpload v-model={ files.value } clearable insetFileList multiple />)

    screen.getAllByCSS('.v-file-upload-item button')[0].focus()
    await userEvent.keyboard(key)

    expect(files.value.map(file => file.name)).toEqual(['second.txt'])
    expect(browse).not.toHaveBeenCalled()
    browse.mockRestore()
  })

  it.each(['{Enter}', ' '])('should browse once with "%s" on the dropzone or its button', async key => {
    const browse = vi.spyOn(HTMLInputElement.prototype, 'click').mockImplementation(() => {})
    render(() => <VFileUpload />)

    screen.getByCSS('.v-file-upload-dropzone').focus()
    await userEvent.keyboard(key)
    expect(browse).toHaveBeenCalledTimes(1)

    screen.getByRole('button', { name: 'Browse Files' }).focus()
    await userEvent.keyboard(key)
    expect(browse).toHaveBeenCalledTimes(2)
    browse.mockRestore()
  })
})
