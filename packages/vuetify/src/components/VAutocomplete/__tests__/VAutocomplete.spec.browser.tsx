// Components
import { VAutocomplete } from '../VAutocomplete'
import { VForm } from '@/components/VForm'

// Utilities
import { render, screen, showcase, userEvent, wait, waitAnimationFrame, waitIdle } from '@test'
import { findAllByRole, queryAllByRole, within } from '@testing-library/vue'
import { commands } from 'vitest/browser'
import { cloneVNode, ref } from 'vue'

const variants = ['underlined', 'outlined', 'filled', 'solo', 'plain'] as const
const densities = ['default', 'comfortable', 'compact'] as const
const items = ['California', 'Colorado', 'Florida', 'Georgia', 'Texas', 'Wyoming'] as const
type State = typeof items[number]

const stories = Object.fromEntries(Object.entries({
  'Default input': <VAutocomplete />,
  Disabled: <VAutocomplete items={ items } disabled />,
  Affixes: <VAutocomplete items={ items } prefix="prefix" suffix="suffix" />,
  'Prepend/append': <VAutocomplete items={ items } prependIcon="$vuetify" appendIcon="$vuetify" />,
  'Prepend/append inner': <VAutocomplete items={ items } prependInnerIcon="$vuetify" appendInnerIcon="$vuetify" />,
  Placeholder: <VAutocomplete items={ items } placeholder="placeholder" persistentPlaceholder />,
}).map(([k, v]) => [k, (
  <div class="d-flex flex-column flex-grow-1">
    { variants.map(variant => (
      densities.map(density => (
        <div class="d-flex align-start" style="gap: 0.4rem; height: 100px;">
          { cloneVNode(v, { variant, density, label: `${variant} ${density}` }) }
          { cloneVNode(v, { variant, density, label: `with value`, modelValue: ['California'] }) }
          { cloneVNode(v, { variant, density, label: `chips`, chips: true, modelValue: ['California'] }) }
          <VAutocomplete
            variant={ variant }
            density={ density }
            modelValue={['California']}
            label="selection slot"
            { ...v.props }
          >
            {{
              selection: ({ item }) => {
                return item
              },
            }}
          </VAutocomplete>
        </div>
      ))
    )).flat()}
  </div>
)]))

describe('VAutocomplete', () => {
  it.each([
    [':autofill', 'CA'],
    [':autofill', 'California'],
    [':-webkit-autofill', 'CA'],
    [':-webkit-autofill', 'California'],
  ])('should match %s text %s against item titles or values', async (selector, value) => {
    const model = ref()

    render(() => (
      <VAutocomplete
        v-model={ model.value }
        items={[{ title: 'California', value: 'CA' }]}
      />
    ))

    const input = screen.getByCSS('input')
    vi.spyOn(input, 'matches').mockImplementation(candidate => candidate === selector)

    await userEvent.fill(input, value)
    input.dispatchEvent(new Event('change', { bubbles: true }))

    expect(model.value).toBe('CA')
  })

  it.each([
    ['{Tab}', 'after'],
    ['{Shift>}{Tab}{/Shift}', 'before'],
  ])('should leave the field with a single %s while the menu is open', async (keys, target) => {
    const menu = ref(false)
    render(() => (
      <>
        <button data-testid="before">before</button>
        <VAutocomplete items={ items } openOnFocus v-model:menu={ menu.value } />
        <button data-testid="after">after</button>
      </>
    ))

    screen.getByCSS('.v-autocomplete input[type="text"]').focus()
    await expect.poll(() => menu.value).toBe(true)

    await userEvent.keyboard(keys)
    await expect.poll(() => menu.value).toBe(false)
    await expect.poll(() => document.activeElement).toBe(screen.getByTestId(target))
  })

  it('should clear focused state after interacting with content and moving to sibling field', async () => {
    const menuA = ref(false)
    const menuB = ref(false)
    render(() => (
      <div class="d-flex">
        <VAutocomplete
          v-model:menu={ menuA.value }
          data-testid="field-a"
          items={['Apple', 'Banana']}
        >
          {{
            'menu-footer': () => (
              <div data-testid="footer-a" style="padding: 16px; height: 40px;">
                <button>Clear</button>
                <button>Done</button>
              </div>
            ),
          }}
        </VAutocomplete>
        <VAutocomplete
          v-model:menu={ menuB.value }
          data-testid="field-b"
          items={['Cherry', 'Date']}
        />
      </div>
    ))

    const fieldARoot = screen.getByTestId('field-a')
    const inputA = screen.getByCSS('[data-testid="field-a"] input')
    const inputB = screen.getByCSS('[data-testid="field-b"] input')

    await userEvent.click(inputA)
    await waitIdle()
    expect(menuA.value).toBe(true)
    expect(fieldARoot).toHaveClass('v-input--focused')

    const footerA = screen.getByTestId('footer-a')
    footerA.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }))
    inputA.blur()
    await waitIdle()

    await userEvent.click(inputB)
    await waitIdle()
    await wait(300)

    expect(menuA.value).toBe(false)
    expect(fieldARoot).not.toHaveClass('v-input--focused')
  })

  it('should select input text on keyboard focus but not on click', async () => {
    render(() => (
      <>
        <button data-testid="before">before</button>
        <VAutocomplete items={ items } modelValue="California" />
      </>
    ))

    const input = screen.getByCSS('input[type="text"]') as HTMLInputElement

    screen.getByTestId('before').focus()
    await userEvent.tab()
    await waitAnimationFrame()
    expect([input.selectionStart, input.selectionEnd]).toEqual([0, 'California'.length])

    await userEvent.tab({ shift: true })
    await waitAnimationFrame()

    await userEvent.click(input)
    await waitAnimationFrame()
    expect(input.selectionStart).toBe(input.selectionEnd)
  })

  it('should keep the selected title in the input when blurred', async () => {
    render(() => (
      <>
        <button data-testid="before">before</button>
        <VAutocomplete items={ items } modelValue="California" />
      </>
    ))

    const input = screen.getByCSS('input[type="text"]') as HTMLInputElement
    expect(input.value).toBe('California')

    await userEvent.click(input)
    await waitIdle()
    await userEvent.type(input, 'xyz')
    expect(input.value).not.toBe('California')

    screen.getByTestId('before').focus()
    await waitAnimationFrame()
    expect(input.value).toBe('California')
  })

  it('should keep filtering when ArrowDown reopens the menu after Escape', async () => {
    render(() => <VAutocomplete items={ items } />)

    const input = screen.getByCSS('input[type="text"]')
    const options = () => screen.queryAllByRole('option').map(option => option.textContent)

    await userEvent.click(input)
    await userEvent.keyboard('Colo')
    await expect.poll(options).toEqual(['Colorado'])

    await userEvent.keyboard('{Escape}')
    await expect.poll(() => screen.queryByRole('listbox')).toBeNull()
    expect(input).toHaveValue('Colo')

    await userEvent.keyboard('{ArrowDown}')
    await expect.poll(options).toEqual(['Colorado'])
  })

  it('should reopen on refocus after a search with no matches hides the menu', async () => {
    render(() => <VAutocomplete items={ items } hideNoData />)

    const input = screen.getByCSS('input[type="text"]')
    await userEvent.click(input)
    await screen.findByRole('listbox')
    await userEvent.keyboard('xyz')
    await expect.poll(() => screen.queryByRole('listbox')).toBeNull()

    await userEvent.click(document.body)
    await userEvent.click(input)
    await expect.poll(() => screen.queryAllByRole('option')).toHaveLength(items.length)
  })

  it('should show the full list when reopened after an abandoned search', async () => {
    render(() => (
      <>
        <button data-testid="before">before</button>
        <VAutocomplete items={ items } modelValue="California" />
      </>
    ))

    const input = screen.getByCSS('input[type="text"]') as HTMLInputElement

    // keyboard focus selects the title, so typing replaces it without clearing the model
    screen.getByTestId('before').focus()
    await userEvent.tab()
    await waitAnimationFrame()
    await userEvent.type(input, 'Colo')
    const filtered = await screen.findAllByRole('option')
    expect(filtered).toHaveLength(1)

    screen.getByTestId('before').focus()
    await waitAnimationFrame()
    expect(input.value).toBe('California')

    await userEvent.click(input)
    await waitIdle()
    const reopened = await screen.findAllByRole('option')
    expect(reopened).toHaveLength(items.length)
  })

  it('should not return focus to the input on click-outside', async () => {
    const menu = ref(false)
    render(() => (
      <div class="d-flex">
        <VAutocomplete
          v-model:menu={ menu.value }
          data-testid="field"
          items={['Apple', 'Banana']}
        />
        <div data-testid="outside" style="height: 80px; padding: 24px;">outside</div>
      </div>
    ))

    const input = screen.getByCSS('[data-testid="field"] input')
    await userEvent.click(input)
    await waitIdle()
    expect(menu.value).toBe(true)

    await userEvent.click(screen.getByTestId('outside'))
    await waitIdle()

    expect(menu.value).toBe(false)
    await wait(300)
    expect(menu.value).toBe(false)
    expect(document.activeElement).not.toBe(input)
  })

  it('should not auto-close the sibling menu after clicking an empty area in this menu', async () => {
    const menuA = ref(false)
    const menuB = ref(false)
    render(() => (
      <div class="d-flex">
        <VAutocomplete
          v-model:menu={ menuA.value }
          data-testid="field-a"
          items={['Apple', 'Banana']}
        >
          {{
            'menu-footer': () => (
              <div data-testid="footer-a" style="padding: 16px; height: 40px;">
                <button>Clear</button>
                <button>Done</button>
              </div>
            ),
          }}
        </VAutocomplete>
        <VAutocomplete
          v-model:menu={ menuB.value }
          data-testid="field-b"
          items={['Cherry', 'Date']}
        />
      </div>
    ))

    const inputA = screen.getByCSS('[data-testid="field-a"] input')
    const inputB = screen.getByCSS('[data-testid="field-b"] input')

    await userEvent.click(inputA)
    await waitIdle()
    expect(menuA.value).toBe(true)

    const footerA = screen.getByTestId('footer-a')
    footerA.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }))
    inputA.blur()
    await waitIdle()

    await userEvent.click(inputB)
    await waitIdle()

    expect(menuB.value).toBe(true)
    await wait(300)
    expect(menuB.value).toBe(true)
  })

  it('should stay open when clicking an empty area inside menu-footer slot', async () => {
    const menu = ref(false)
    render(() => (
      <VAutocomplete
        v-model:menu={ menu.value }
        items={['Apple', 'Banana']}
      >
        {{
          'menu-footer': () => (
            <div data-testid="footer-empty" style="padding: 16px; height: 40px;">
              <button>Clear</button>
              <button>Done</button>
            </div>
          ),
        }}
      </VAutocomplete>
    ))

    const input = screen.getByCSS('input[type="text"]')
    await userEvent.click(input)
    await waitIdle()
    expect(menu.value).toBe(true)

    const footer = screen.getByTestId('footer-empty')
    footer.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }))
    input.blur()
    await waitIdle()

    expect(menu.value).toBe(true)
  })

  it('should keep menu open and repair focus when the focused item is removed', async () => {
    const menu = ref(false)
    render(() => (
      <VAutocomplete
        v-model:menu={ menu.value }
        items={ Array.from({ length: 50 }, (_, i) => `Item ${i + 1}`) }
      />
    ))

    const input = screen.getByCSS('input[type="text"]')
    await userEvent.click(input)
    await waitIdle()
    expect(menu.value).toBe(true)

    // Arrow-navigation (navigationStrategy="focus") puts real DOM focus on an item.
    const option = screen.getAllByRole('option')[0]
    option.focus()
    await waitIdle()
    expect(document.activeElement).toBe(option)

    // Recycling/reload removes the focused node from the DOM (what VVirtualScroll
    // or an async items reload does); focus falls to <body> and the menu closes.
    option.remove()
    await waitIdle()
    await wait(300)

    // Repaired: focus returns into the menu content and the menu stays open.
    expect(menu.value).toBe(true)
    expect(screen.getByRole('listbox').contains(document.activeElement)).toBe(true)
  })

  it('should return focus to the field when a reload leaves no item to focus', async () => {
    const items = ref(Array.from({ length: 50 }, (_, i) => `Item ${i + 1}`))
    const menu = ref(false)
    render(() => (
      <VAutocomplete v-model:menu={ menu.value } items={ items.value } />
    ))

    const input = screen.getByCSS('input[type="text"]')
    await userEvent.click(input)
    await waitIdle()
    expect(menu.value).toBe(true)

    const option = screen.getAllByRole('option')[0]
    option.focus()
    await waitIdle()
    expect(document.activeElement).toBe(option)

    // Reload into no-data: the focused item is gone and nothing in the menu is
    // focusable, so focus should fall back to the text field.
    items.value = []
    await waitIdle()
    await wait(300)

    expect(menu.value).toBe(true)
    expect(document.activeElement).toBe(input)
  })

  it('should close only first chip', async () => {
    const items = ['Item 1', 'Item 2', 'Item 3', 'Item 4']

    const selectedItems = ref(['Item 1', 'Item 2', 'Item 3'])

    render(() => (
      <VAutocomplete
        items={ items }
        v-model={ selectedItems.value }
        chips
        closableChips
        multiple
      />
    ))

    const closeButtons = await screen.findAllByTestId('close-chip')
    await userEvent.click(closeButtons[0])

    expect(selectedItems.value).toEqual(['Item 2', 'Item 3'])
  })

  it('should have selected chip with array of strings', async () => {
    const items = ref(['California', 'Colorado', 'Florida'])

    const selectedItems = ref(['California', 'Colorado'])

    const { container } = render(() => (
      <VAutocomplete
        v-model={ selectedItems.value }
        items={ items.value }
        chips
        multiple
        closableChips
      />
    ))

    await userEvent.click(container)
    await commands.waitStable('.v-list')

    const menu = await screen.findByRole('listbox')

    let activeItems = await findAllByRole(menu, 'option', { selected: true })
    expect(activeItems).toHaveLength(2)

    await userEvent.click(activeItems[0])
    activeItems = await findAllByRole(menu, 'option', { selected: true })
    expect(activeItems).toHaveLength(1)
    expect(selectedItems.value).toEqual(['Colorado'])

    await userEvent.click(await screen.findByTestId('close-chip'))
    expect(screen.queryAllByTestId('close-chip')).toHaveLength(0)
    expect(selectedItems.value).toEqual([])
  })

  it('should have selected chip with return-object', async () => {
    const items = ref([
      {
        title: 'Item 1',
        value: 'item1',
      },
      {
        title: 'Item 2',
        value: 'item2',
      },
    ])

    const selectedItems = ref([
      {
        title: 'Item 1',
        value: 'item1',
      },
    ])

    const { container } = render(() => (
      <VAutocomplete
        v-model={ selectedItems.value }
        items={ items.value }
        returnObject
        chips
        multiple
      />
    ))

    await userEvent.click(container)
    await commands.waitStable('.v-list')

    const menu = await screen.findByRole('listbox')

    let activeItems = await findAllByRole(menu, 'option', { selected: true })
    expect(activeItems).toHaveLength(1)

    await userEvent.click(activeItems[0])
    expect(selectedItems.value).toHaveLength(0)
    activeItems = queryAllByRole(menu, 'option', { selected: true })
    expect(activeItems).toHaveLength(0)
  })

  it('should work with objects when using multiple and item-value', async () => {
    const items = ref([
      {
        text: 'Item 1',
        id: 'item1',
      },
      {
        text: 'Item 2',
        id: 'item2',
      },
      {
        text: 'Item 3',
        id: 'item3',
      },
    ])

    const selectedItems = ref([
      {
        text: 'Item 1',
        id: 'item1',
      },
      {
        text: 'Item 2',
        id: 'item2',
      },
    ])

    const { container } = render(() => (
      <VAutocomplete
        v-model={ selectedItems.value }
        items={ items.value }
        multiple
        returnObject
        itemTitle="text"
        itemValue="id"
      />
    ))

    await userEvent.click(container)
    await commands.waitStable('.v-list')

    const menu = await screen.findByRole('listbox')

    const activeItems = await findAllByRole(menu, 'option', { selected: true })
    expect(activeItems).toHaveLength(2)

    const inputField = await screen.findByCSS('.v-field')
    expect(inputField).toHaveTextContent('Item 1')
    expect(inputField).toHaveTextContent('Item 2')

    await userEvent.click(activeItems[0])

    expect(inputField).not.toHaveTextContent('Item 1')
    expect(inputField).toHaveTextContent('Item 2')
    expect(selectedItems.value).toEqual([{
      text: 'Item 2',
      id: 'item2',
    }])
  })

  it('should clear input on blur when using multiple', async () => {
    const items = ref([
      {
        text: '21',
        id: 'item1',
      },
      {
        text: '22',
        id: 'item2',
      },
      {
        text: '23',
        id: 'item3',
      },
    ])

    const selectedItems = ref([
      {
        text: '21',
        id: 'item1',
      },
      {
        text: '22',
        id: 'item2',
      },
    ])

    const { container } = render(() => (
      <VAutocomplete
        v-model={ selectedItems.value }
        items={ items.value }
        multiple
        itemTitle="text"
        itemValue="text"
      />
    ))

    await userEvent.click(container)

    const menu = await screen.findByRole('listbox')

    const activeItems = await findAllByRole(menu, 'option', { selected: true })
    expect(activeItems).toHaveLength(2)

    expect(document.activeElement).toBe(within(container).getByCSS('input[type="text"]'))

    const input = within(container).getByCSS('input[type="text"]')
    expect(input).toHaveValue('')
  })

  it('should not be clickable when in readonly', async () => {
    const items = ['Item 1', 'Item 2', 'Item 3', 'Item 4']

    const selectedItems = 'Item 1'

    const { element } = render(() => (
      <VAutocomplete
        items={ items }
        modelValue={ selectedItems }
        readonly
      />
    ))

    await userEvent.click(element)

    expect(screen.queryAllByRole('listbox')).toHaveLength(0)
    expect(element).not.toHaveClass('v-select--active-menu')

    screen.getByCSS('input[type="text"]').focus()
    await userEvent.keyboard('{ArrowDown}')

    expect(screen.queryAllByRole('listbox')).toHaveLength(0)
    expect(element).not.toHaveClass('v-select--active-menu')
  })

  it('should not be clickable when in readonly form', async () => {
    const items = ['Item 1', 'Item 2', 'Item 3', 'Item 4']

    const selectedItems = 'Item 1'

    render(() => (
      <VForm readonly>
        <VAutocomplete
          items={ items }
          modelValue={ selectedItems }
          readonly
        />
      </VForm>
    ))

    const element = screen.getByCSS('.v-autocomplete')

    await userEvent.click(element)
    expect(screen.queryAllByRole('listbox')).toHaveLength(0)
    expect(element).not.toHaveClass('v-select--active-menu')

    screen.getByCSS('input[type="text"]').focus()
    await userEvent.keyboard('{ArrowDown}')

    expect(screen.queryAllByRole('listbox')).toHaveLength(0)
    expect(element).not.toHaveClass('v-select--active-menu')
  })

  it('should remove selection if search is cleared', async () => {
    const items = ref([
      { title: 'Item 1', value: 'Item 1' },
      { title: 'Item 2', value: 'Item 2' },
    ])

    const selectedItems = ref(null)
    const removed = vi.fn()

    const { element } = render(() => (
      <VAutocomplete
        v-model={ selectedItems.value }
        items={ items.value }
        returnObject
        onItem:removed={ removed }
      />
    ))

    await userEvent.click(element)
    const options = await screen.findAllByRole('option')
    expect(options).toHaveLength(2)

    await userEvent.click(options[0])

    const input = screen.getByCSS('input[type="text"]')
    expect(input).toHaveValue('Item 1')
    expect(selectedItems.value).toEqual(items.value[0])

    await userEvent.click(input)
    await userEvent.keyboard('{ControlOrMeta>}a{/ControlOrMeta}{Backspace}')
    expect(input).toHaveValue('')
    expect(selectedItems.value).toBeNull()
    expect(removed).toHaveBeenCalledTimes(1)

    await userEvent.click(document.body)
    await expect.poll(() => input).toHaveValue('')
    expect(selectedItems.value).toBeNull()
  })

  describe('mandatory', () => {
    it.each([
      { name: 'scalar', returnObject: false, key: 'Backspace' },
      { name: 'return-object', returnObject: true, key: 'Delete' },
    ])('should preserve a $name selection when search is emptied and blurred', async ({ returnObject, key }) => {
      const choices = [
        { title: 'California', value: 'CA' },
        { title: 'Colorado', value: 'CO' },
      ]
      const model = ref<string | typeof choices[number] | null>(returnObject ? choices[0] : 'CA')
      const updated = vi.fn((value: typeof model.value) => { model.value = value })
      const removed = vi.fn()

      render(() => (
        <>
          <VAutocomplete
            modelValue={ model.value }
            onUpdate:modelValue={ updated }
            onItem:removed={ removed }
            items={ choices }
            returnObject={ returnObject }
            mandatory
          />
          <button data-testid="outside">outside</button>
        </>
      ))

      const input = screen.getByCSS('input[type="text"]')
      expect(input).toHaveValue('California')

      await userEvent.click(input)
      await userEvent.keyboard(`{ControlOrMeta>}a{/ControlOrMeta}{${key}}`)
      expect(input).toHaveValue('')
      expect(model.value).toEqual(returnObject ? choices[0] : 'CA')
      expect(updated).not.toHaveBeenCalled()
      expect(removed).not.toHaveBeenCalled()

      await userEvent.click(screen.getByTestId('outside'))
      await expect.poll(() => input).toHaveValue('California')
      expect(model.value).toEqual(returnObject ? choices[0] : 'CA')
      expect(updated).not.toHaveBeenCalled()
      expect(removed).not.toHaveBeenCalled()

      await userEvent.click(input)
      await userEvent.keyboard('{ControlOrMeta>}a{/ControlOrMeta}Colo')
      await userEvent.click(await screen.findByRole('option'))
      await expect.poll(() => input).toHaveValue('Colorado')
      expect(model.value).toEqual(returnObject ? choices[1] : 'CO')
      expect(updated).toHaveBeenCalledTimes(1)
      expect(removed).toHaveBeenCalledTimes(1)
      expect(removed).toHaveBeenCalledWith(expect.objectContaining({ value: 'CA' }))
    })

    it('should preserve the selected value when a null search is blurred', async () => {
      const search = ref<string | null>('California')
      const updated = vi.fn()
      const removed = vi.fn()

      render(() => (
        <>
          <VAutocomplete
            modelValue="California"
            onUpdate:modelValue={ updated }
            onItem:removed={ removed }
            v-model:search={ search.value }
            items={ items }
            mandatory
          />
          <button data-testid="outside">outside</button>
        </>
      ))

      const input = screen.getByCSS('input[type="text"]')
      await userEvent.click(input)
      search.value = null
      await expect.poll(() => input).toHaveValue('')
      await userEvent.click(screen.getByTestId('outside'))

      await expect.poll(() => input).toHaveValue('California')
      expect(search.value).toBe('California')
      expect(updated).not.toHaveBeenCalled()
      expect(removed).not.toHaveBeenCalled()
    })

    it.each(['chips', 'selection slot'])('should preserve a single selection with %s on keyboard deletion', async selection => {
      const model = ref<State | null>('California')
      const updated = vi.fn((value: State | null) => { model.value = value })
      const removed = vi.fn()

      const { element } = render(() => (
        <VAutocomplete
          modelValue={ model.value }
          onUpdate:modelValue={ updated }
          onItem:removed={ removed }
          items={ items }
          chips={ selection === 'chips' }
          closableChips
          mandatory
        >
          {{
            selection: selection === 'selection slot'
              ? ({ item }) => <span>{ item }</span>
              : undefined,
          }}
        </VAutocomplete>
      ))

      expect(screen.queryByTestId('close-chip')).toBeNull()
      const input = screen.getByCSS('input[type="text"]')
      await userEvent.click(input)
      expect(input).toHaveValue('')
      await userEvent.keyboard('{Backspace}{Delete}{Backspace}')

      expect(input).toHaveValue('')
      expect(model.value).toBe('California')
      expect(within(element).getByText('California')).toBeVisible()
      expect(updated).not.toHaveBeenCalled()
      expect(removed).not.toHaveBeenCalled()
    })

    it('should allow keyboard removal down to one selected item', async () => {
      const model = ref<readonly State[]>(['California', 'Colorado'])
      const updated = vi.fn((value: readonly State[]) => { model.value = value })
      const removed = vi.fn()

      const { element } = render(() => (
        <VAutocomplete
          modelValue={ model.value }
          onUpdate:modelValue={ updated }
          onItem:removed={ removed }
          items={ items }
          multiple
          chips
          mandatory
        />
      ))

      const input = screen.getByCSS('input[type="text"]')
      await userEvent.click(input)
      await userEvent.keyboard('{Backspace}{Delete}')
      expect(model.value).toEqual(['California'])
      expect(updated).toHaveBeenCalledTimes(1)
      expect(removed).toHaveBeenCalledWith(expect.objectContaining({ value: 'Colorado' }))
      updated.mockClear()
      removed.mockClear()

      await userEvent.keyboard('{Backspace}{Delete}{Backspace}{Backspace}')
      expect(input).toHaveValue('')
      expect(model.value).toEqual(['California'])
      expect(within(element).getByText('California')).toBeVisible()
      expect(updated).not.toHaveBeenCalled()
      expect(removed).not.toHaveBeenCalled()
    })

    it('should allow menu deselection down to one selected item', async () => {
      const model = ref<readonly State[]>(['California', 'Colorado'])
      const updated = vi.fn((value: readonly State[]) => { model.value = value })
      const removed = vi.fn()

      render(() => (
        <VAutocomplete
          modelValue={ model.value }
          onUpdate:modelValue={ updated }
          onItem:removed={ removed }
          items={ items }
          multiple
          mandatory
        />
      ))

      await userEvent.click(screen.getByCSS('input[type="text"]'))
      await userEvent.click(await screen.findByRole('option', { name: 'California', selected: true }))
      expect(model.value).toEqual(['Colorado'])
      expect(updated).toHaveBeenCalledTimes(1)
      expect(removed).toHaveBeenCalledWith(expect.objectContaining({ value: 'California' }))
      updated.mockClear()
      removed.mockClear()

      await userEvent.click(screen.getByRole('option', { name: 'Colorado', selected: true }))
      expect(model.value).toEqual(['Colorado'])
      expect(screen.getByRole('option', { name: 'Colorado', selected: true })).toBeVisible()
      expect(updated).not.toHaveBeenCalled()
      expect(removed).not.toHaveBeenCalled()
    })

    it('should only expose chip close buttons while more than one item is selected', async () => {
      const model = ref<readonly State[]>(['California', 'Colorado'])
      const updated = vi.fn((value: readonly State[]) => { model.value = value })
      const removed = vi.fn()

      const { element } = render(() => (
        <VAutocomplete
          modelValue={ model.value }
          onUpdate:modelValue={ updated }
          onItem:removed={ removed }
          items={ items }
          multiple
          chips
          closableChips
          mandatory
        />
      ))

      expect(screen.getAllByTestId('close-chip')).toHaveLength(2)
      await userEvent.click(screen.getAllByTestId('close-chip')[0])
      expect(model.value).toEqual(['Colorado'])
      expect(within(element).getByText('Colorado')).toBeVisible()
      expect(screen.queryAllByTestId('close-chip')).toHaveLength(0)
      expect(updated).toHaveBeenCalledTimes(1)
      expect(removed).toHaveBeenCalledWith(expect.objectContaining({ value: 'California' }))
    })

    it.each([false, true])('should take precedence over clearable with multiple=%s', async multiple => {
      const mandatory = ref(true)
      const model = ref<State | readonly State[] | null>(multiple ? ['California', 'Colorado'] : 'California')
      const updated = vi.fn((value: typeof model.value) => { model.value = value })
      const removed = vi.fn()

      render(() => (
        <VAutocomplete
          modelValue={ model.value }
          onUpdate:modelValue={ updated }
          onItem:removed={ removed }
          items={ items }
          label="State"
          multiple={ multiple }
          mandatory={ mandatory.value }
          clearable
          persistentClear
        />
      ))

      await userEvent.click(screen.getByCSS('input[type="text"]'))
      expect(screen.queryByRole('button', { name: 'Clear State' })).toBeNull()
      expect(updated).not.toHaveBeenCalled()
      expect(removed).not.toHaveBeenCalled()

      mandatory.value = false
      const clear = await screen.findByRole('button', { name: 'Clear State' })
      await userEvent.click(clear)
      await expect.poll(() => model.value).toEqual(multiple ? [] : null)
      expect(updated).toHaveBeenCalledTimes(1)
      expect(removed).toHaveBeenCalledTimes(multiple ? 2 : 1)
    })

    it.each([false, true])('should allow an initially empty and externally reset model with multiple=%s', async multiple => {
      const model = ref<State | readonly State[] | null>(multiple ? [] : null)
      const updated = vi.fn((value: typeof model.value) => { model.value = value })
      const removed = vi.fn()

      const { element } = render(() => (
        <div>
          <VAutocomplete
            modelValue={ model.value }
            onUpdate:modelValue={ updated }
            onItem:removed={ removed }
            items={ items }
            multiple={ multiple }
            mandatory
          />
          <button data-testid="outside">outside</button>
        </div>
      ))

      const input = screen.getByCSS('input[type="text"]') as HTMLInputElement
      expect(input).toHaveValue('')
      await userEvent.click(input)
      await screen.findByRole('listbox')
      expect(screen.queryAllByRole('option', { selected: true })).toHaveLength(0)
      await userEvent.click(screen.getByTestId('outside'))
      expect(model.value).toEqual(multiple ? [] : null)

      model.value = multiple ? ['California'] : 'California'
      await expect.poll(() => input.value || within(element).queryByText('California')?.textContent).toBe('California')

      model.value = multiple ? [] : null
      await expect.poll(() => input).toHaveValue('')
      await expect.poll(() => within(element).queryByText('California')).toBeNull()
      expect(model.value).toEqual(multiple ? [] : null)
      expect(updated).not.toHaveBeenCalled()
      expect(removed).not.toHaveBeenCalled()
    })
  })

  it('should keep editing search when a controlled single model rejects clearing', async () => {
    const model = ref<State>('California')
    const updated = vi.fn((value: State | null) => {
      if (value !== null) model.value = value
    })

    render(() => (
      <VAutocomplete
        modelValue={ model.value }
        onUpdate:modelValue={ updated }
        items={ items }
      />
    ))

    const input = screen.getByCSS('input[type="text"]') as HTMLInputElement
    await userEvent.click(input)
    await userEvent.keyboard('{ControlOrMeta>}a{/ControlOrMeta}{Backspace}')
    expect(input).toHaveValue('')
    expect(updated).toHaveBeenCalledWith(null)
    expect(model.value).toBe('California')

    await userEvent.keyboard('{Backspace}Colo')
    expect(input).toHaveValue('Colo')
    expect([input.selectionStart, input.selectionEnd]).toEqual([4, 4])
    await userEvent.keyboard('{Backspace}')
    expect(input).toHaveValue('Col')
    expect([input.selectionStart, input.selectionEnd]).toEqual([3, 3])
    expect(model.value).toBe('California')
  })

  // https://github.com/vuetifyjs/vuetify/issues/16210
  it('should return item object as the argument of item-title function', async () => {
    const items = [
      { id: 1, name: 'a' },
      { id: 2, name: 'b' },
    ]

    const selectedItems = ref(null)

    const itemTitle = vi.fn((item: any) => {
      return 'Item: ' + JSON.stringify(item)
    })

    const { element } = render(() => (
      <VAutocomplete
        items={ items }
        v-model={ selectedItems.value }
        itemTitle={ itemTitle }
        itemValue="id"
      />
    ))

    await userEvent.click(element)
    await commands.waitStable('.v-list')

    await userEvent.click(screen.getAllByRole('option')[0])
    expect(selectedItems.value).toBe(1)

    expect(itemTitle).toHaveBeenCalledWith({ id: 1, name: 'a' }, expect.anything())

    expect(element).toHaveTextContent('Item: {"id":1,"name":"a"}')
  })

  // https://github.com/vuetifyjs/vuetify/issues/16442
  describe('null value', () => {
    it('should allow null as legit itemValue', async () => {
      const items = [
        { name: 'Default Language', code: null },
        { code: 'en-US', name: 'English' },
        { code: 'de-DE', name: 'German' },
      ]

      const selectedItems = null

      const { element } = render(() => (
        <VAutocomplete
          items={ items }
          modelValue={ selectedItems }
          itemTitle="name"
          itemValue="code"
        />
      ))

      expect(element).toHaveTextContent('Default Language')
    })

    it('should mark input as "not dirty" when the v-model is null, but null is not present in the items', async () => {
      const items = [
        { code: 'en-US', name: 'English' },
        { code: 'de-DE', name: 'German' },
      ]

      render(() => (
        <VAutocomplete
          label="Language"
          items={ items }
          modelValue={ null }
          itemTitle="name"
          itemValue="code"
        />
      ))

      expect(screen.getByCSS('.v-field')).not.toHaveClass('v-field--dirty')
    })
  })

  describe('hide-selected', () => {
    it('should hide selected item(s)', async () => {
      const items = ['Item 1', 'Item 2', 'Item 3', 'Item 4']
      const selectedItems = ['Item 1', 'Item 2']

      const { element } = render(() => (
        <VAutocomplete
          items={ items }
          modelValue={ selectedItems }
          hideSelected
          multiple
        />
      ))

      await userEvent.click(element)
      await commands.waitStable('.v-list')

      const listItems = screen.getAllByRole('option')
      expect(listItems).toHaveLength(2)
      expect(listItems[0]).toHaveTextContent('Item 3')
      expect(listItems[1]).toHaveTextContent('Item 4')
    })
  })

  // https://github.com/vuetifyjs/vuetify/issues/16055
  it('should not replicate html select hotkeys in v-autocomplete', async () => {
    const items = ref(['aaa', 'foo', 'faa'])

    const selectedItems = ref(undefined)

    const { element } = render(() => (
      <VAutocomplete
        v-model={ selectedItems.value }
        items={ items.value }
      />
    ))

    await userEvent.click(element)
    await userEvent.keyboard('f')
    await expect.poll(() => screen.findAllByRole('option')).toHaveLength(2)
    expect(selectedItems.value).toBeUndefined()
  })

  it('should conditionally show placeholder', async () => {
    const { rerender, getByCSS } = render(VAutocomplete, {
      props: { placeholder: 'Placeholder' },
    })

    const input = getByCSS('input[type="text"]')
    expect(input).toHaveAttribute('placeholder', 'Placeholder')

    await rerender({ label: 'Label' })
    await expect.element(input).toBeVisible()
    expect(Number(window.getComputedStyle(input, '::placeholder').opacity)).toBe(0)

    input.focus()
    await waitAnimationFrame()
    expect(input).toHaveAttribute('placeholder', 'Placeholder')
    await expect.element(input).toBeVisible()
    expect(Number(window.getComputedStyle(input, '::placeholder').opacity)).toBeGreaterThan(0.2)

    input.blur()
    await rerender({ persistentPlaceholder: true })
    expect(input).toHaveAttribute('placeholder', 'Placeholder')
    await expect.element(input).toBeVisible()
    expect(Number(window.getComputedStyle(input, '::placeholder').opacity)).toBeGreaterThan(0.2)

    await rerender({ modelValue: 'Foobar' })
    expect(input).not.toHaveAttribute('placeholder')

    await rerender({ multiple: true, modelValue: ['Foobar'] })
    expect(input).not.toHaveAttribute('placeholder')
  })

  it('should keep TextField focused while selecting items from open menu', async () => {
    const { element } = render(() => (
      <VAutocomplete
        multiple
        items={['California', 'Colorado', 'Florida', 'Georgia', 'Texas', 'Wyoming']}
      />
    ))

    await userEvent.click(element)

    await userEvent.keyboard('{ArrowDown}{ArrowDown}{ArrowDown}c')

    expect(document.activeElement).toBe(within(element).getByCSS('input[type="text"]'))
  })

  it('should not open menu when closing a chip', async () => {
    const { element } = render(() => (
      <VAutocomplete
        chips
        closableChips
        items={['foo', 'bar']}
        label="Autocomplete"
        modelValue={['foo', 'bar']}
        multiple
      />
    ))

    expect(screen.queryByRole('listbox')).toBeNull()

    await userEvent.click(screen.getAllByTestId('close-chip')[0])
    await waitAnimationFrame()
    expect(screen.queryByRole('listbox')).toBeNull()

    await userEvent.click(screen.getAllByTestId('close-chip')[0])
    await waitAnimationFrame()
    expect(screen.queryByRole('listbox')).toBeNull()

    await userEvent.click(element)
    await screen.findByRole('listbox')

    await userEvent.keyboard('{Escape}')
    await expect.poll(() => screen.queryByRole('listbox')).toBeNull()
  })

  it('should close menu on control click with close-on-input-click', async () => {
    const { element } = render(() => (
      <VAutocomplete items={['foo', 'bar']} closeOnInputClick />
    ))

    await userEvent.click(element)
    await screen.findByRole('listbox')

    await userEvent.click(element)
    await expect.poll(() => screen.queryByRole('listbox')).toBeNull()
  })

  describe('auto-select-first', () => {
    async function setup () {
      const selectedItems = ref()
      const { element } = render(() => (
        <VAutocomplete
          v-model={ selectedItems.value }
          items={['California', 'Colorado', 'Florida', 'Georgia', 'Texas', 'Wyoming']}
          multiple
          autoSelectFirst
        />
      ))
      const getItems = () => screen.queryAllByRole('option')

      await userEvent.click(element)
      await commands.waitStable('.v-list')
      await expect.poll(getItems).toHaveLength(6)

      await userEvent.keyboard('Cal')
      await expect.poll(() => getItems()[0]).toHaveClass('v-list-item--active')

      return { selectedItems, element, getItems }
    }

    it('should auto-select-first item when pressing enter', async () => {
      const { selectedItems, getItems } = await setup()

      await userEvent.keyboard('{Enter}')
      await expect.poll(getItems).toHaveLength(1)
      expect(selectedItems.value).toStrictEqual(['California'])
    })

    it('should auto-select-first item when pressing tab', async () => {
      const { selectedItems, getItems } = await setup()

      await userEvent.keyboard('{Tab}')
      await expect.poll(getItems).toHaveLength(0)
      expect(selectedItems.value).toStrictEqual(['California'])
    })

    it.each(['Tab', 'Enter'])('should not select a suggestion on %s after Escape', async key => {
      const { selectedItems, getItems } = await setup()

      await userEvent.keyboard('{Escape}')
      await expect.poll(getItems).toHaveLength(0)
      await userEvent.keyboard(`{${key}}`)
      expect(selectedItems.value).toBeUndefined()
    })

    it('should not auto-select-first item when blur', async () => {
      const { selectedItems, getItems } = await setup()

      await userEvent.click(document.body)
      await expect.poll(getItems).toHaveLength(0)
      expect(selectedItems.value).toBeUndefined()
    })
  })

  // https://github.com/vuetifyjs/vuetify/issues/18796
  // https://github.com/vuetifyjs/vuetify/issues/19235
  it('should allow deleting single selection via closable-chips', async () => {
    const selectedItem = ref('California')

    const { getByTestId } = render(() => (
      <VAutocomplete
        v-model={ selectedItem.value }
        chips
        closableChips
        items={['California', 'Colorado', 'Florida', 'Georgia', 'Texas', 'Wyoming']}
      />
    ))

    await userEvent.click(getByTestId('close-chip'))
    expect(selectedItem.value).toBeNull()
  })

  it('should allow deleting multiple selection via closable-chips', async () => {
    const selectedItem = ref(['California'])

    const { getByTestId } = render(() => (
      <VAutocomplete
        v-model={ selectedItem.value }
        chips
        closableChips
        multiple
        items={['California', 'Colorado', 'Florida', 'Georgia', 'Texas', 'Wyoming']}
      />
    ))

    await userEvent.click(getByTestId('close-chip'))
    expect(selectedItem.value).toHaveLength(0)
  })

  // https://github.com/vuetifyjs/vuetify/issues/19261
  it('should not remove single selection on list item click', async () => {
    const selectedItem = ref('abc')

    const { element } = render(() => (
      <VAutocomplete
        v-model={ selectedItem.value }
        items={['abc', 'def']}
      />
    ))

    await userEvent.click(element)
    await commands.waitStable('.v-list')
    const items = await screen.findAllByRole('option')
    expect(items).toHaveLength(2)

    await userEvent.click(items[0])
    await waitAnimationFrame()
    expect(selectedItem.value).toBe('abc')
  })

  // https://github.com/vuetifyjs/vuetify/issues/18556
  it('should show menu if focused and items are added', async () => {
    const { rerender } = render(VAutocomplete)

    await userEvent.keyboard('{Tab}')
    await waitAnimationFrame()
    expect(screen.queryByRole('listbox')).toBeNull()

    await rerender({ items: ['Foo', 'Bar'] })
    await expect(screen.findByRole('listbox')).resolves.toBeVisible()
  })

  // https://github.com/vuetifyjs/vuetify/issues/19346
  it('should not show menu when focused and existing non-empty items are changed', async () => {
    const { element, rerender } = render(VAutocomplete, {
      props: { items: ['Foo', 'Bar'] },
    })

    await userEvent.click(element)
    await expect.poll(() => screen.findByRole('listbox')).toBeVisible()

    await userEvent.click(screen.getAllByRole('option')[0])
    await rerender({ items: ['Foo', 'Bar', 'test', 'test 2'] })
    await waitIdle()
    await expect.poll(() => screen.queryByRole('listbox')).toBeNull()
  })

  // https://github.com/vuetifyjs/vuetify/issues/17573
  // When using selection slot or chips, input displayed next to chip/selection slot should be always empty
  it('should always have empty input value when it is unfocused and when using selection slot or chips', async () => {
    const items = ['Item 1', 'Item 2', 'Item 3', 'Item 4']
    const selectedItem = ref('Item 1')

    const { element, getByCSS } = render(() => (
      <VAutocomplete
        items={ items }
        chips
        v-model={ selectedItem.value }
      />
    ))

    await userEvent.click(element)
    const input = getByCSS('input[type="text"]')
    expect(input).toHaveValue('')

    // Blur input with a custom search input value
    await userEvent.keyboard('test')
    input.blur()
    await expect.poll(() => selectedItem.value).toBe('Item 1')
    expect(input).toHaveValue('')

    // Search existing item and click to select
    await userEvent.click(element)
    expect(input).toHaveValue('')
    await userEvent.keyboard('Item 1')
    await userEvent.click(await screen.findByRole('option'))
    await expect.poll(() => selectedItem.value).toBe('Item 1')
  })

  it('should not fire @update:focus twice when clicking bottom of input', async () => {
    const onFocus = vi.fn()
    const { element } = render(() => (
      <VAutocomplete onUpdate:focused={ onFocus } />
    ))

    await userEvent.click(element, { position: { x: 10, y: 55 } })

    expect(onFocus).toHaveBeenCalledTimes(1)
  })

  it('should return focus to the field on Escape when eager', async () => {
    render(() => <VAutocomplete items={ items } eager />)

    const input = screen.getByCSS('.v-autocomplete input[type="text"]')
    await userEvent.click(input)
    await expect.poll(() => screen.queryByRole('listbox')).toBeVisible()

    await userEvent.keyboard('{ArrowDown}')
    await expect.poll(() => screen.getAllByRole('option').at(0)).toHaveFocus()

    await userEvent.keyboard('{Escape}')
    await expect.poll(() => document.activeElement).toBe(input)
  })

  describe('menu-header and menu-footer slots', () => {
    it('should render menu-header and menu-footer slots', async () => {
      const { element } = render(() => (
        <VAutocomplete menu items={['Item #1', 'Item #2']}>
          {{
            'menu-header': () => (
              <div data-testid="header-content">My Header</div>
            ),
            'menu-footer': () => (
              <div data-testid="footer-content">My Footer</div>
            ),
          }}
        </VAutocomplete>
      ))

      await userEvent.click(element)
      await commands.waitStable('.v-list')

      expect(screen.getByTestId('header-content')).toHaveTextContent('My Header')
      expect(screen.getByTestId('footer-content')).toHaveTextContent('My Footer')
    })

    it('should navigate between header, list, and footer with Tab', async () => {
      const { element } = render(() => (
        <VAutocomplete menu items={['Item #1', 'Item #2', 'Item #3']}>
          {{
            'menu-header': () => (
              <div>
                <button data-testid="header-btn">Header Button</button>
              </div>
            ),
            'menu-footer': () => (
              <div>
                <button data-testid="footer-btn">Footer Button</button>
              </div>
            ),
          }}
        </VAutocomplete>
      ))

      await userEvent.click(element)
      await commands.waitStable('.v-list')

      // Navigate to list first
      await userEvent.keyboard('{ArrowDown}')
      await expect.poll(() => screen.getByTestId('header-btn')).toHaveFocus()

      // Tab to list
      await userEvent.keyboard('{Tab}')
      expect(screen.getAllByRole('option').at(0)).toHaveFocus()

      // Tab to footer
      await userEvent.keyboard('{Tab}')
      expect(screen.getByTestId('footer-btn')).toHaveFocus()

      // Shift+Tab back to list
      await userEvent.keyboard('{Shift>}{Tab}{/Shift}')
      await expect.poll(() => screen.getAllByRole('option').at(0)).toHaveFocus()

      // Shift+Tab back to header
      await userEvent.keyboard('{Shift>}{Tab}{/Shift}')
      expect(screen.getByTestId('header-btn')).toHaveFocus()
    })
  })

  describe('native form submission', () => {
    const objectItems = [
      { title: 'Item 1', value: 1 },
      { title: 'Item 2', value: 2 },
      { title: 'Item 3', value: 3 },
    ]

    it('should include selected value in form data for single selection', async () => {
      let submittedData: FormData | null = null

      render(() => (
        <form
          onSubmit={ e => {
            e.preventDefault()
            submittedData = new FormData(e.target as HTMLFormElement)
          }}
        >
          <VAutocomplete name="field" items={ objectItems } modelValue={ objectItems[0] } />
          <button type="submit">Submit</button>
        </form>
      ))

      await userEvent.click(screen.getByRole('button', { name: 'Submit' }))

      expect(submittedData!.get('field')).toBe('1')
    })

    it('should include selected values in form data for multiple selection', async () => {
      let submittedData: FormData | null = null

      render(() => (
        <form
          onSubmit={ e => {
            e.preventDefault()
            submittedData = new FormData(e.target as HTMLFormElement)
          }}
        >
          <VAutocomplete multiple name="field" items={ objectItems } modelValue={[objectItems[0], objectItems[1]]} />
          <button type="submit">Submit</button>
        </form>
      ))

      await userEvent.click(screen.getByRole('button', { name: 'Submit' }))

      const values = submittedData!.getAll('field')
      expect(values).toEqual(['1', '2'])
    })

    it('should not submit any value when nothing is selected', async () => {
      let submittedData: FormData | null = null

      render(() => (
        <form
          onSubmit={ e => {
            e.preventDefault()
            submittedData = new FormData(e.target as HTMLFormElement)
          }}
        >
          <VAutocomplete name="field" items={ objectItems } />
          <button type="submit">Submit</button>
        </form>
      ))

      await userEvent.click(screen.getByRole('button', { name: 'Submit' }))

      expect(submittedData!.has('field')).toBe(false)
    })

    it('should associate with a form outside its tree via the form attribute', async () => {
      let submittedData: FormData | null = null

      render(() => (
        <>
          <form
            id="outer"
            onSubmit={ e => {
              e.preventDefault()
              submittedData = new FormData(e.target as HTMLFormElement)
            }}
          >
            <button type="submit">Submit</button>
          </form>
          <VAutocomplete form="outer" name="field" items={ objectItems } modelValue={ objectItems[0] } />
        </>
      ))

      await userEvent.click(screen.getByRole('button', { name: 'Submit' }))

      expect(submittedData!.get('field')).toBe('1')
    })
  })

  describe('virtual list with selection', () => {
    const manyItems = Array.from({ length: 1000 }, (_, i) => i)

    beforeEach(() => commands.setReduceMotionDisabled())

    afterEach(() => commands.setReduceMotionEnabled())

    it('should open near the selected item on Enter', async () => {
      render(() => (
        <VAutocomplete items={ manyItems } modelValue={ 100 } />
      ))

      await userEvent.tab()
      await userEvent.keyboard('{Enter}')
      await commands.waitStable('.v-list')
      await expect.poll(() => screen.getAllByRole('option')
        .map(el => el.textContent))
        .toContain('100')
    })

    it('should move arrows from the selected item', async () => {
      render(() => (
        <VAutocomplete items={ manyItems } modelValue={ 100 } />
      ))

      await userEvent.tab()
      await userEvent.keyboard('{Enter}')
      await commands.waitStable('.v-list')
      await expect.poll(() => screen.getAllByRole('option')
        .map(el => el.textContent))
        .toContain('100')

      await userEvent.keyboard('{ArrowDown}')
      expect(document.activeElement?.textContent?.trim()).toBe('101')

      await userEvent.keyboard('{ArrowUp}')
      expect(document.activeElement?.textContent?.trim()).toBe('100')
    })

    it('should reset the list window when filtering after open with selection', async () => {
      render(() => (
        <VAutocomplete items={ manyItems } modelValue={ 102 } />
      ))

      await userEvent.tab()
      await userEvent.keyboard('{Enter}')
      await commands.waitStable('.v-list')
      await expect.poll(() => screen.getAllByRole('option')
        .map(el => el.textContent))
        .toContain('102')

      await userEvent.keyboard('1')
      await waitIdle()

      await expect.poll(() => screen.getAllByRole('option')[0]?.textContent?.trim()).toBe('1')
      expect(screen.getAllByRole('option').map(el => el.textContent?.trim()))
        .not.toContain('102')
    })

    it('should enter the filtered list from either end', async () => {
      render(() => (
        <VAutocomplete items={ manyItems } modelValue={ 102 } />
      ))

      await userEvent.tab()
      await userEvent.keyboard('{Enter}')
      await commands.waitStable('.v-list')
      await userEvent.keyboard('1')
      await waitIdle()
      await expect.poll(() => screen.getAllByRole('option')[0]?.textContent?.trim()).toBe('1')

      await userEvent.keyboard('{ArrowDown}')
      await expect.poll(() => document.activeElement?.textContent?.trim()).toBe('1')

      await userEvent.keyboard('{ArrowUp}')
      await expect.poll(() => document.activeElement?.textContent?.trim()).toBe('991')

      await userEvent.keyboard('{ArrowDown}')
      await expect.poll(() => document.activeElement?.textContent?.trim()).toBe('1')
    })

    it('should use ArrowUp to reach the last of the long list', async () => {
      render(() => (
        <VAutocomplete items={ manyItems } />
      ))

      await userEvent.keyboard('{Tab}{ArrowUp}')
      await commands.waitStable('.v-list')
      await expect.poll(() => document.activeElement?.textContent?.trim()).toBe('999')
      expect(screen.getAllByRole('option').map(el => el.textContent)).toContain('999')
    })

    it('should ArrowUp to the last filtered item from the field', async () => {
      render(() => (
        <VAutocomplete items={ manyItems } />
      ))

      await userEvent.tab()
      await userEvent.keyboard('1')
      await waitIdle()
      await expect.poll(() => screen.getAllByRole('option')[0]?.textContent?.trim()).toBe('1')

      await userEvent.keyboard('{ArrowUp}')
      await expect.poll(() => document.activeElement?.textContent?.trim()).toBe('991')
    })

    it('should wrap ArrowUp from first item to last of the full list', async () => {
      render(() => (
        <VAutocomplete items={ manyItems } />
      ))

      await userEvent.tab()
      await userEvent.keyboard('{Enter}')
      await commands.waitStable('.v-list')
      await userEvent.keyboard('{ArrowDown}')
      await expect.poll(() => document.activeElement?.textContent?.trim()).toBe('0')

      await userEvent.keyboard('{ArrowUp}')
      await expect.poll(() => document.activeElement?.textContent?.trim()).toBe('999')

      const viewport = screen.getByCSS('.v-overlay__content')
      const active = document.activeElement as HTMLElement
      const viewRect = viewport.getBoundingClientRect()
      const activeRect = active.getBoundingClientRect()
      expect(activeRect.bottom).toBeGreaterThan(viewRect.top)
      expect(activeRect.top).toBeLessThan(viewRect.bottom)
    })

    it('should keep checkboxes in sync with the model while filtering', async () => {
      render(() => (
        <VAutocomplete items={ manyItems } modelValue={[1]} multiple />
      ))

      await userEvent.tab()
      await userEvent.keyboard('{Enter}')
      await commands.waitStable('.v-list')
      await userEvent.keyboard('1')
      await waitIdle()

      const checked = () => screen.getAllByRole('option')
        .filter(el => el.querySelector('input:checked'))
        .map(el => el.textContent?.trim())

      await expect.poll(() => screen.getAllByRole('option')[0]?.textContent?.trim()).toBe('1')
      expect(checked()).toEqual(['1'])
    })
  })

  showcase({ stories })
})
