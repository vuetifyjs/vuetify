// Components
import { VFileUpload } from '../VFileUpload'

// Utilities
import { render, screen, userEvent } from '@test'
import { ref } from 'vue'

describe('VFileUpload', () => {
  const getInput = () => screen.getByCSS('input[type="file"]') as HTMLInputElement
  const getNames = (files: Iterable<File>) => Array.from(files, file => file.name)

  it('should keep the remaining files in the native input', async () => {
    const files = ref<File[]>([])
    render(() => <VFileUpload v-model={ files.value } clearable multiple required />)

    for (const name of ['first.txt', 'second.txt', 'third.txt']) {
      await userEvent.upload(getInput(), new File([name], name))
    }
    await userEvent.click(screen.getAllByCSS('.v-file-upload-item button')[2])

    expect(getNames(files.value)).toEqual(['first.txt', 'second.txt'])
    expect(getNames(getInput().files!)).toEqual(['first.txt', 'second.txt'])
    expect(getInput().checkValidity()).toBe(true)
  })
})
