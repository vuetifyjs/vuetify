// Components
import { VFileInput } from '../VFileInput'
import { VBtn } from '@/components/VBtn'
import { VDialog } from '@/components/VDialog'
import { VForm } from '@/components/VForm'

// Utilities
import { CenteredGrid, render, screen, showcase, userEvent } from '@test'
import { cloneVNode, defineComponent, ref, shallowRef } from 'vue'

const oneMBFile = new File([new ArrayBuffer(1021576)], '1MB file')
const twoMBFile = new File([new ArrayBuffer(2021152)], '2MB file')
const textFile = new File(['text'], 'text.txt')

function transferOf (file: File) {
  const dataTransfer = new DataTransfer()
  dataTransfer.items.add(file)
  return dataTransfer
}

const variants = ['underlined', 'outlined', 'filled', 'solo', 'plain'] as const
const densities = ['default', 'comfortable', 'compact'] as const
const items = ['California', 'Colorado', 'Florida', 'Georgia', 'Texas', 'Wyoming'] as const

const stories = Object.fromEntries(Object.entries({
  'Default input': <VFileInput />,
  Disabled: <VFileInput items={ items } disabled />,
  'Prepend/append': <VFileInput items={ items } prependIcon="$vuetify" appendIcon="$vuetify" />,
  'Prepend/append inner': <VFileInput items={ items } prependInnerIcon="$vuetify" appendInnerIcon="$vuetify" />,
  Placeholder: <VFileInput items={ items } placeholder="placeholder" persistentPlaceholder />,
}).map(([k, v]) => [k, (
  <div class="d-flex flex-column flex-grow-1">
    { variants.map(variant => (
      densities.map(density => (
        <div class="d-flex align-start" style="gap: 0.4rem; height: 100px;">
          { cloneVNode(v, { variant, density, label: `${variant} ${density}` }) }
          { cloneVNode(v, { variant, density, label: `with value`, modelValue: [oneMBFile, twoMBFile] }) }
          { cloneVNode(v, { variant, density, label: `chips`, chips: true, modelValue: [oneMBFile, twoMBFile] }) }
          <VFileInput
            variant={ variant }
            density={ density }
            modelValue={[oneMBFile, twoMBFile]}
            label="selection slot"
            { ...v.props }
          >
            {{
              selection: ({ fileNames }) => {
                return fileNames.map(f => f)
              },
            }}
          </VFileInput>
        </div>
      ))
    )).flat()}
  </div>
)]))

describe('VFileInput', () => {
  it('should focus the input when opened inside a dialog with autofocus', async () => {
    render(() => (
      <VBtn>
        Open
        <VDialog activator="parent">
          <div>
            <VFileInput label="before" />
            <VFileInput label="autofocus" autofocus data-testid="field" />
          </div>
        </VDialog>
      </VBtn>
    ))

    await userEvent.click(screen.getByCSS('button'))
    await expect.poll(() => screen.getByTestId('field').querySelector('input')).toHaveFocus()
  })

  it('should add file', async () => {
    const model = ref()
    const { element } = render(() => (
      <VFileInput v-model={ model.value } />
    ))

    const input = screen.getByCSS('input')

    await userEvent.upload(input, textFile)
    expect(element).toHaveTextContent('text.txt')
    expect(model.value).toEqual(expect.objectContaining({ name: 'text.txt' }))
  })

  it('should show number of files', async () => {
    const { element } = render(() => (
      <VFileInput modelValue={[oneMBFile, twoMBFile]} multiple counter />
    ))

    expect(element).toHaveTextContent('2 files')
  })

  it('should show size of files', async () => {
    const { element } = render(() => (
      <VFileInput modelValue={[oneMBFile, twoMBFile]} multiple showSize />
    ))

    expect(element).toHaveTextContent('1MB file (1.0 MB), 2MB file (2.0 MB)')
  })

  it('should show total size of files in counter', async () => {
    const { element } = render(() => (
      <VFileInput modelValue={[oneMBFile, twoMBFile]} multiple counter showSize />
    ))

    expect(element).toHaveTextContent('2 files (3.0 MB in total)')
  })

  it('should conditionally show placeholder', async () => {
    const { rerender } = render(VFileInput, {
      props: { placeholder: 'Placeholder' },
    })

    const fileInput = screen.getByCSS('input[type="file"]')
    const placeholderInput = () => screen.queryByCSS('input[type="text"]')
    await expect.element(placeholderInput()).toHaveAttribute('placeholder', 'Placeholder')
    await expect.element(placeholderInput()).toHaveAttribute('inert')

    await rerender({ label: 'Label' })
    await expect.poll(placeholderInput).toBeNull()
    fileInput.focus()
    await expect.poll(placeholderInput).not.toBeNull()
    fileInput.blur()
    await expect.poll(placeholderInput).toBeNull()

    await rerender({ persistentPlaceholder: true })
    await expect.element(placeholderInput()).toHaveAttribute('placeholder', 'Placeholder')

    await rerender({ modelValue: oneMBFile })
    await expect.poll(placeholderInput).toBeNull()
  })

  it('should clear input', async () => {
    const model = ref([oneMBFile, twoMBFile])
    const { element } = render(() => (
      <VFileInput v-model={ model.value } multiple />
    ))

    await userEvent.click(screen.getByLabelText(/clear/i))

    expect(element).not.toHaveTextContent('1MB file, 2MB file')
    expect(model.value).toHaveLength(0)
    expect(screen.getByCSS('input')).toHaveValue('')
  })

  it('should support removing clearable icon', async () => {
    render(() => (
      <VFileInput modelValue={[oneMBFile, twoMBFile]} clearable={ false } />
    ))

    expect(screen.queryAllByLabelText(/clear/i)).toHaveLength(0)
  })

  it('should be disabled', async () => {
    render(() => (
      <VFileInput modelValue={[oneMBFile, twoMBFile]} disabled />
    ))
    expect(screen.getByCSS('input')).toBeDisabled()
  })

  it.each(['disabled', 'readonly'] as const)('should ignore dropped and pasted files in a %s form', async state => {
    const isLocked = shallowRef(true)
    const onUpdate = vi.fn()
    render(() => (
      <VForm { ...{ [state]: isLocked.value } }>
        <VFileInput multiple onUpdate:modelValue={ onUpdate } />
      </VForm>
    ))

    const field = screen.getByCSS('.v-field')
    const input = screen.getByCSS('input[type="file"]')
    const dragover = new DragEvent('dragover', { dataTransfer: transferOf(oneMBFile), cancelable: true })
    field.dispatchEvent(dragover)
    expect(dragover.defaultPrevented).toBe(false)
    field.dispatchEvent(new DragEvent('drop', { dataTransfer: transferOf(oneMBFile) }))
    input.dispatchEvent(new ClipboardEvent('paste', { clipboardData: transferOf(twoMBFile) }))

    isLocked.value = false
    await expect.element(input).not.toHaveAttribute(state)
    field.dispatchEvent(new DragEvent('drop', { dataTransfer: transferOf(textFile) }))

    await expect.poll(() => onUpdate).toHaveBeenCalledExactlyOnceWith([expect.objectContaining({ name: 'text.txt' })])
  })

  it('should support no prepend icon', async () => {
    render(() => (
      <VFileInput modelValue={[oneMBFile, twoMBFile]} prependIcon="" />
    ))
    expect(screen.queryAllByCSS('.v-file-input .v-input__prepend')).toHaveLength(0)
  })

  it('should support chips', () => {
    render(() => (
      <VFileInput modelValue={[oneMBFile, twoMBFile]} chips />
    ))
    expect(screen.getAllByCSS('.v-file-input .v-chip')).toHaveLength(2)
  })

  // https://github.com/vuetifyjs/vuetify/issues/8167
  it('should not emit change event when input is blurred', async () => {
    const change = vi.fn()
    const update = vi.fn()
    render(() => (
      <VFileInput onChange={ change } onUpdate:modelValue={ update } />
    ))

    const input = screen.getByCSS('input')
    input.focus()
    await userEvent.upload(input, textFile)
    await userEvent.tab()

    expect(change).toHaveBeenCalledTimes(1)
    expect(update).toHaveBeenCalledTimes(1)
  })

  it('should put extra attributes on input', () => {
    render(() => (
      <VFileInput label="foo" accept="image/*" />
    ))
    expect(screen.getByCSS('input')).toHaveAttribute('accept', 'image/*')
  })

  // https://github.com/vuetifyjs/vuetify/issues/16486
  it('should reset the underlying HTMLInput when model is controlled input', async () => {
    render(defineComponent({
      setup () {
        const files = ref<File[]>([])
        const onReset = () => {
          files.value = []
        }
        return () => (
          <CenteredGrid width="400px">
            <VFileInput modelValue={ files.value } />
            <button type="button" onClick={ onReset }>Reset Model Value</button>
          </CenteredGrid>
        )
      },
    }))

    const input = screen.getByCSS('input') as HTMLInputElement
    expect(input.files).toHaveLength(0)

    // add file
    await userEvent.upload(input, textFile)
    expect(input.files).toHaveLength(1)

    // reset input from wrapper/parent component
    await userEvent.click(screen.getByText(/reset/i))
    expect(input.files).toHaveLength(0)

    // add same file again
    await userEvent.upload(input, textFile)
    expect(input.files).toHaveLength(1)

    // reset input from wrapper/parent component
    await userEvent.click(screen.getByText(/reset/i))
    expect(input.files).toHaveLength(0)
  })

  it('hides details when using hide-details="auto" and counter without files', async () => {
    const model = ref<File[]>([])
    const { queryByCSS } = render(() => (
      <VFileInput hideDetails="auto" counter v-model={ model.value }></VFileInput>
    ))

    expect(queryByCSS('.v-input__details')).toHaveClass('v-input__details--hidden')

    model.value = [oneMBFile]
    await expect.poll(() => queryByCSS('.v-input__details')).not.toHaveClass('v-input__details--hidden')
  })

  showcase({ stories })
})
