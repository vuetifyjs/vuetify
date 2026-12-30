// Components
import { VSelect } from '../VSelect'
import { VAutocomplete } from '@/components/VAutocomplete'
import { VBtn } from '@/components/VBtn'
import { VCard } from '@/components/VCard'
import { VCombobox } from '@/components/VCombobox'
import { VDefaultsProvider } from '@/components/VDefaultsProvider'
import { VDialog } from '@/components/VDialog'
import { VForm } from '@/components/VForm'
import { VListItem } from '@/components/VList'
import { VMenu } from '@/components/VMenu'
import { VTextField } from '@/components/VTextField'

// Utilities
import { commands, page, render, screen, showcase, userEvent, wait, waitForClickable } from '@test'
import { getAllByRole, waitFor } from '@testing-library/vue'
import { cloneVNode, computed, nextTick, ref } from 'vue'

const variants = ['underlined', 'outlined', 'filled', 'solo', 'plain'] as const
const densities = ['default', 'comfortable', 'compact'] as const
const items = ['California', 'Colorado', 'Florida', 'Georgia', 'Texas', 'Wyoming'] as const

const stories = Object.fromEntries(Object.entries({
  'Default input': <VSelect items={ items } />,
  Disabled: <VSelect items={ items } disabled />,
  Affixes: <VSelect items={ items } prefix="prefix" suffix="suffix" />,
  'Prepend/append': <VSelect items={ items } prependIcon="$vuetify" appendIcon="$vuetify" />,
  'Prepend/append inner': <VSelect items={ items } prependInnerIcon="$vuetify" appendInnerIcon="$vuetify" />,
  Placeholder: <VSelect items={ items } placeholder="placeholder" persistentPlaceholder />,
}).map(([k, v]) => [k, (
  <div class="d-flex flex-column flex-grow-1">
    { variants.map(variant => (
      densities.map(density => (
        <div class="d-flex align-start" style="gap: 0.4rem; height: 100px;">
          { cloneVNode(v, { variant, density, label: `${variant} ${density}` }) }
          { cloneVNode(v, { variant, density, label: `with value`, modelValue: ['California'] }) }
          { cloneVNode(v, { variant, density, label: `chips`, chips: true, modelValue: ['California'] }) }
          <VSelect
            variant={ variant }
            density={ density }
            modelValue={['California']}
            label="selection slot"
            { ...v.props }
          >{{
              selection: ({ item }) => {
                return item
              },
            }}
          </VSelect>
        </div>
      ))
    )).flat()}
  </div>
)]))

describe('VSelect', () => {
  it.each(['field', 'form'])('should keep its value when disabling the %s with a controlled menu open', async disabledSource => {
    const disabled = ref(false)
    const value = ref('Apple')
    const onUpdateMenu = vi.fn()

    render(() => (
      <VForm disabled={ disabledSource === 'form' && disabled.value }>
        <VSelect
          v-model={ value.value }
          label="Fruit"
          items={['Apple', 'Orange', 'Pear']}
          menu
          onUpdate:menu={ onUpdateMenu }
          disabled={ disabledSource === 'field' ? disabled.value : undefined }
        />
      </VForm>
    ))

    const input = screen.getByRole('combobox', { name: 'Fruit' })
    const option = await screen.findByRole('option', { name: 'Orange' })
    disabled.value = true
    await expect.element(input).toBeDisabled()
    await userEvent.click(option)

    expect(value.value).toBe('Apple')
  })

  it.each([
    [':autofill', 'CA'],
    [':autofill', 'California'],
    [':-webkit-autofill', 'CA'],
    [':-webkit-autofill', 'California'],
  ])('should match %s text %s against item titles or values', async (selector, value) => {
    const model = ref()

    render(() => (
      <VSelect
        v-model={ model.value }
        items={[{ title: 'California', value: 'CA' }]}
      />
    ))

    const input = screen.getByCSS('input')
    vi.spyOn(input, 'matches').mockImplementation(candidate => candidate === selector)

    await userEvent.fill(input, value)

    expect(model.value).toBe('CA')
  })

  describe('open-on-focus', () => {
    it('should open the menu when the input is focused', async () => {
      render(() => (
        <>
          <button data-testid="before">before</button>
          <VSelect items={ items } openOnFocus />
        </>
      ))

      screen.getByTestId('before').focus()
      await userEvent.keyboard('{Tab}')

      await expect.poll(() => screen.queryAllByRole('option')).not.toStrictEqual([])
    })

    it('should open again after the menu was closed by an outside click', async () => {
      const menu = ref(false)
      render(() => (
        <>
          <button data-testid="outside">outside</button>
          <VSelect items={ items } openOnFocus v-model:menu={ menu.value } />
        </>
      ))

      const input = screen.getByCSS('.v-select input[type="text"]')
      input.focus()
      await expect.poll(() => menu.value).toBe(true)

      await userEvent.click(screen.getByTestId('outside'))
      await expect.poll(() => menu.value).toBe(false)

      input.focus()
      await expect.poll(() => menu.value).toBe(true)
    })

    it.each([
      ['{Tab}', 'after'],
      ['{Shift>}{Tab}{/Shift}', 'before'],
    ])('should leave the field with a single %s while the menu is open', async (keys, target) => {
      const menu = ref(false)
      render(() => (
        <>
          <button data-testid="before">before</button>
          <VSelect items={ items } openOnFocus v-model:menu={ menu.value } />
          <button data-testid="after">after</button>
        </>
      ))

      screen.getByCSS('.v-select input[type="text"]').focus()
      await expect.poll(() => menu.value).toBe(true)

      await userEvent.keyboard(keys)
      await expect.poll(() => menu.value).toBe(false)
      await expect.poll(() => document.activeElement).toBe(screen.getByTestId(target))
    })

    it('should not reopen after Escape when a click landed on dead space in the menu', async () => {
      const menu = ref(false)
      render(() => (
        <>
          <button data-testid="before">before</button>
          <VSelect items={ items } openOnFocus v-model:menu={ menu.value }>
            {{
              'menu-header': () => <div data-testid="dead-space" style="padding: 16px">Header</div>,
            }}
          </VSelect>
        </>
      ))

      screen.getByTestId('before').focus()
      await userEvent.keyboard('{Tab}')
      await expect.poll(() => menu.value).toBe(true)

      await userEvent.click(screen.getByTestId('dead-space'))
      await userEvent.keyboard('{Escape}')
      await wait(300)

      expect(menu.value).toBe(false)
    })
  })

  it('should stay focused when a click lands on dead space in the menu', async () => {
    const { element } = render(() => (
      <VSelect items={ items }>
        {{
          'menu-header': () => <div data-testid="dead-space" style="padding: 16px">Header</div>,
        }}
      </VSelect>
    ))

    await userEvent.click(element)
    await screen.findByRole('listbox')

    await userEvent.click(screen.getByTestId('dead-space'))
    await wait(60)

    expect(element).toHaveClass('v-input--focused')

    await userEvent.click(screen.getAllByRole('option')[0])
    await expect.poll(() => document.activeElement).toBe(screen.getByCSS('.v-select input[type="text"]'))
  })

  it('should toggle menu with dropdown icon', async () => {
    const { element } = render(() => (
      <VSelect items={['Item #1', 'Item #2']} />
    ))

    const menuIcon = screen.getByCSS('.v-icon')
    expect(screen.queryAllByCSS('.v-list-item')).toHaveLength(0)
    expect(element).not.toHaveClass('v-select--active-menu')

    await userEvent.click(menuIcon)
    await expect.poll(() => screen.queryAllByCSS('.v-list-item')).toHaveLength(2)
    expect(element).toHaveClass('v-select--active-menu')

    await userEvent.click(menuIcon)
    await expect.poll(() => screen.queryAllByCSS('.v-list-item')).toHaveLength(0)
    expect(element).not.toHaveClass('v-select--active-menu')
  })

  it('should render selection slot', () => {
    const items = [
      { title: 'a' },
      { title: 'b' },
      { title: 'c' },
    ]
    let model: { title: string }[] = [{ title: 'b' }]

    render(() => (
      <VSelect
        multiple
        returnObject
        items={ items }
        modelValue={ model }
        onUpdate:modelValue={ val => model = val }
      >
        {{
          selection: ({ item, index }) => {
            return item.title.toUpperCase()
          },
        }}
      </VSelect>
    ))

    expect(screen.getByCSS('.v-select__selection')).toHaveTextContent('B')
  })

  it('should render prepend-item slot', () => {
    render(() => (
      <VSelect menu items={['Item #1', 'Item #2']}>
        {{
          'prepend-item': () => (
            <VListItem title="Foo"></VListItem>
          ),
        }}
      </VSelect>
    ))

    expect(screen.getAllByCSS('.v-list-item')[0]).toHaveTextContent('Foo')
  })

  it('should render append-item slot', () => {
    render(() => (
      <VSelect menu items={['Item #1', 'Item #2']}>
        {{
          'append-item': () => (
            <VListItem title="Foo"></VListItem>
          ),
        }}
      </VSelect>
    ))
    expect(screen.getAllByCSS('.v-list-item').at(-1)).toHaveTextContent('Foo')
  })

  it.each([
    ['VSelect > VChip defaults should override chip size', { VSelect: { VChip: { size: 'large' } } }, 'v-chip--size-large'],
    ['unscoped VChip defaults should not apply', { VChip: { size: 'large' } }, 'v-chip--size-small'],
  ])('%s', async (_, defaults, expected) => {
    render(() => (
      <VDefaultsProvider defaults={ defaults }>
        <VSelect items={ items } modelValue={['California']} chips multiple />
      </VDefaultsProvider>
    ))

    expect(screen.getByCSS('.v-chip')).toHaveClass(expected)
  })

  it('should close only first chip', async () => {
    const items = ['Item 1', 'Item 2', 'Item 3', 'Item 4']

    const selectedItems = ['Item 1', 'Item 2', 'Item 3']

    render(() => (
      <VSelect
        items={ items }
        modelValue={ selectedItems }
        chips
        closableChips
        multiple
      />
    ))

    await userEvent.click(screen.getAllByTestId('close-chip')[0])
    await expect.poll(() => screen.getAllByCSS('.v-chip')).toHaveLength(2)
  })

  it('should not multiply duplicate items in the model', async () => {
    const model = ref<string[]>([])

    const { element } = render(() => (
      <VSelect v-model={ model.value } items={['Alabama', 'Alabama', 'Alaska']} multiple />
    ))

    await userEvent.click(element)
    const options = await screen.findAllByRole('option')
    await waitForClickable(options[0])
    await userEvent.click(options[0])
    expect(model.value).toStrictEqual(['Alabama'])

    await userEvent.click(options[2])
    expect(model.value).toStrictEqual(['Alabama', 'Alaska'])

    await userEvent.click(options[1])
    expect(model.value).toStrictEqual(['Alaska'])

    expect('Multiple nodes with the same ID').toHaveBeenTipped()
  })

  describe('prefilled data', () => {
    it('should work with array of strings when using multiple', async () => {
      const items = ['California', 'Colorado', 'Florida']

      const selectedItems = ref(['California', 'Colorado'])

      const { element } = render(() => (
        <VSelect v-model={ selectedItems.value } items={ items } multiple chips closableChips />
      ))

      await userEvent.click(element)
      await expect(screen.findAllByRole('option', { selected: true })).resolves.toHaveLength(2)

      const option = screen.getAllByRole('option')[2]
      await waitForClickable(option)
      await userEvent.click(option)
      expect(selectedItems.value).toStrictEqual(['California', 'Colorado', 'Florida'])

      await userEvent.click(screen.getAllByTestId('close-chip')[0])
      expect(screen.getAllByCSS('.v-chip')).toHaveLength(2)
      expect(selectedItems.value).toStrictEqual(['Colorado', 'Florida'])
    })

    it('should work with objects when using multiple', async () => {
      const items = [
        {
          title: 'Item 1',
          value: 'item1',
        },
        {
          title: 'Item 2',
          value: 'item2',
        },
        {
          title: 'Item 3',
          value: 'item3',
        },
      ]

      const selectedItems = ref(
        [
          {
            title: 'Item 1',
            value: 'item1',
          },
          {
            title: 'Item 2',
            value: 'item2',
          },
        ]
      )

      const { element } = render(() => (
        <VSelect
          v-model={ selectedItems.value }
          items={ items }
          multiple
          chips
          closableChips
          returnObject
        />
      ))

      await userEvent.click(element)
      await expect(screen.findAllByRole('option', { selected: true })).resolves.toHaveLength(2)
      const option = screen.getAllByRole('option')[2]
      await waitForClickable(option)
      await userEvent.click(option)
      expect(selectedItems.value).toStrictEqual([
        {
          title: 'Item 1',
          value: 'item1',
        },
        {
          title: 'Item 2',
          value: 'item2',
        },
        {
          title: 'Item 3',
          value: 'item3',
        },
      ])

      await userEvent.click(screen.getAllByTestId('close-chip')[0])
      expect(screen.getAllByCSS('.v-chip')).toHaveLength(2)
      expect(selectedItems.value).toStrictEqual([
        {
          title: 'Item 2',
          value: 'item2',
        },
        {
          title: 'Item 3',
          value: 'item3',
        },
      ])
    })

    it('should work with objects when using multiple and item-value', async () => {
      const items = [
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
      ]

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

      const { element } = render(() => (
        <VSelect
          v-model={ selectedItems.value }
          items={ items }
          multiple
          returnObject
          itemTitle="text"
          itemValue="id"
        />
      ))

      await userEvent.click(element)
      await commands.waitStable('.v-list')
      const options = screen.getAllByRole('option', { selected: true })
      expect(options).toHaveLength(2)
      expect(element).toHaveTextContent('Item 1')
      expect(element).toHaveTextContent('Item 2')

      await waitForClickable(options[0])
      await userEvent.click(options[0])
      expect(selectedItems.value).toStrictEqual([{
        text: 'Item 2',
        id: 'item2',
      }])
    })
  })

  it('should not be clickable when in readonly', async () => {
    const items = ['Item 1', 'Item 2', 'Item 3', 'Item 4']

    const selectedItems = 'Item 1'

    const { element } = render(() => (
      <VSelect
        items={ items }
        modelValue={ selectedItems }
        readonly
      />
    ))

    await userEvent.click(element)

    expect(screen.queryAllByRole('option')).toHaveLength(0)
    expect(screen.queryAllByRole('listbox')).toHaveLength(0)

    await userEvent.keyboard('{ArrowDown}')
    expect(screen.queryAllByRole('option')).toHaveLength(0)
    expect(screen.queryAllByRole('listbox')).toHaveLength(0)
  })

  it('should not be clickable when in readonly form', async () => {
    const items = ['Item 1', 'Item 2', 'Item 3', 'Item 4']

    const selectedItems = 'Item 1'

    const { element } = render(() => (
      <VForm readonly>
        <VSelect
          items={ items }
          modelValue={ selectedItems }
          readonly
        />
      </VForm>
    ))

    await userEvent.click(element)

    expect(screen.queryAllByRole('option')).toHaveLength(0)
    expect(screen.queryAllByRole('listbox')).toHaveLength(0)

    await userEvent.keyboard('{ArrowDown}')
    expect(screen.queryAllByRole('option')).toHaveLength(0)
    expect(screen.queryAllByRole('listbox')).toHaveLength(0)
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
        <VSelect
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
        <VSelect
          label="Language"
          items={ items }
          modelValue={ null }
          itemTitle="name"
          itemValue="code"
        />
      ))
      expect(screen.queryAllByCSS('.v-field--dirty')).toHaveLength(0)
    })
  })

  it('should conditionally show placeholder', async () => {
    const { rerender } = render(VSelect, {
      props: { placeholder: 'Placeholder' },
    })

    const input = screen.getByCSS('input[type="text"]')
    await expect.element(input).toHaveAttribute('placeholder', 'Placeholder')

    await rerender({ label: 'Label' })
    await expect.element(input).not.toHaveAttribute('placeholder')
    input.focus()
    await expect.element(input).toHaveAttribute('placeholder', 'Placeholder')
    input.blur()
    await expect.element(input).not.toHaveAttribute('placeholder')

    await rerender({ persistentPlaceholder: true })
    await expect.element(input).toHaveAttribute('placeholder', 'Placeholder')

    await rerender({ modelValue: 'Foobar' })
    await expect.element(input).not.toHaveAttribute('placeholder')

    await rerender({ multiple: true, modelValue: ['Foobar'] })
    await expect.element(input).not.toHaveAttribute('placeholder')
  })

  // https://github.com/vuetifyjs/vuetify/issues/16210
  it('should return item object as the argument of item-title function', async () => {
    const items = [
      { id: 1, name: 'a' },
      { id: 2, name: 'b' },
    ]

    const selectedItems = ref(null)

    const itemTitleFunc = vi.fn((item: any) => (
      'Item: ' + JSON.stringify(item)
    ))

    const { element } = render(() => (
      <VSelect
        items={ items }
        modelValue={ selectedItems }
        itemTitle={ itemTitleFunc }
        itemValue="id"
      />
    ))

    await userEvent.click(element)
    await commands.waitStable('.v-list')
    await userEvent.click(screen.getAllByRole('option')[0])
    expect(selectedItems.value).toBe(1)
    expect(itemTitleFunc).toHaveBeenCalledWith({ id: 1, name: 'a' }, expect.anything())
    expect(element).toHaveTextContent(`Item: {"id":1,"name":"a"}`)
  })

  describe('hide-selected', () => {
    it('should hide selected item(s)', async () => {
      const items = ['Item 1', 'Item 2', 'Item 3', 'Item 4']

      const selectedItems = ref(['Item 1', 'Item 2'])

      const { element } = render(() => (
        <VSelect v-model={ selectedItems.value } items={ items } multiple hideSelected />
      ))

      await userEvent.click(element)
      await commands.waitStable('.v-list')
      const options = screen.getAllByRole('option')
      expect(options).toHaveLength(2)
      expect(options[0]).toHaveTextContent('Item 3')
      expect(options[1]).toHaveTextContent('Item 4')
    })

    // https://github.com/vuetifyjs/vuetify/issues/19806
    it('should hide selected item(s) with return-object', async () => {
      const selectedItem = ref({ text: 'Item 1', id: 'item1' })
      const items = [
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
      ]
      const { element } = render(() => (
        <VSelect
          v-model={ selectedItem.value }
          hideSelected
          items={ items }
          itemTitle="text"
          itemValue="id"
          returnObject
        />
      ))

      await userEvent.click(element)
      await commands.waitStable('.v-list')
      expect(screen.queryAllByRole('option', { selected: true })).toHaveLength(0)
      let options = screen.getAllByRole('option')
      expect(options).toHaveLength(2)
      expect(options[0]).toHaveTextContent('Item 2')

      await waitForClickable(options[0])
      await userEvent.click(options[0])
      expect(selectedItem.value).toStrictEqual({ text: 'Item 2', id: 'item2' })
      expect(screen.queryAllByRole('option', { selected: true })).toHaveLength(0)
      options = screen.getAllByRole('option')
      expect(options).toHaveLength(2)
      expect(options[0]).toHaveTextContent('Item 1')
    })
  })

  // https://github.com/vuetifyjs/vuetify/issues/16055
  it('should select item after typing its first few letters', async () => {
    const items = ['aaa', 'foo', 'faa']
    const selectedItems = ref()

    const { element } = render(() => (
      <VSelect
        v-model={ selectedItems.value }
        items={ items }
      />
    ))

    await userEvent.click(element)
    await commands.waitStable('.v-list')
    await userEvent.keyboard('f')
    expect(screen.getAllByRole('option')).toHaveLength(3)
    expect(selectedItems.value).toBe('foo')
  })

  it('should keep the menu open during multi-character typeahead', async () => {
    const selected = ref<string>()
    const items = ['Alabama', 'Alaska', 'American Samoa', 'Arizona']

    render(() => (
      <VSelect v-model={ selected.value } items={ items } />
    ))

    await userEvent.tab()
    await userEvent.keyboard('{Enter}')
    await commands.waitStable('.v-list')

    await userEvent.keyboard('a')
    expect(selected.value).toBe('Alabama')
    expect(screen.getByCSS('.v-overlay--active')).toBeTruthy()

    await userEvent.keyboard('m')
    expect(selected.value).toBe('American Samoa')
    expect(screen.getByCSS('.v-overlay--active')).toBeTruthy()
  })

  it('should keep TextField focused while selecting items from open menu', async () => {
    const { element } = render(() => (
      <VSelect
        items={['California', 'Colorado', 'Florida', 'Georgia', 'Texas', 'Wyoming']}
      />
    ))

    await userEvent.click(element)
    await commands.waitStable('.v-list')
    await userEvent.keyboard('{ArrowDown}')
    await userEvent.keyboard('{ArrowDown}')
    await userEvent.keyboard('{ArrowDown}')
    expect(screen.getByCSS('.v-field')).toHaveClass('v-field--focused')
  })

  it('should not open menu when closing a chip', async () => {
    const { element } = render(() => (
      <VSelect
        chips
        closableChips
        items={['foo', 'bar']}
        label="Select"
        modelValue={['foo', 'bar']}
        multiple
      />
    ))

    await expect.poll(() => screen.queryByRole('listbox')).toBeNull()
    await userEvent.click(screen.getAllByTestId('close-chip')[1])
    await expect.poll(() => screen.queryByRole('listbox')).toBeNull()
    await userEvent.click(screen.getByTestId('close-chip'))
    await expect.poll(() => screen.queryByRole('listbox')).toBeNull()
    await userEvent.click(element)
    await expect.poll(() => screen.queryByRole('listbox')).toBeVisible()
    await userEvent.keyboard('{Escape}')
    await expect.poll(() => screen.queryByRole('listbox')).toBeNull()
  })

  const openWithKey = (key: string) => async () => {
    screen.getByCSS('.v-select input[type="text"]').focus()
    await userEvent.keyboard(key)
  }

  it.each([
    ['click', () => userEvent.click(screen.getByCSS('.v-select .v-field'))],
    ['ArrowDown', openWithKey('{ArrowDown}')],
    ['ArrowUp', openWithKey('{ArrowUp}')],
  ])('should center the selected item when opening the menu with %s', async (_label, open) => {
    const longList = Array.from({ length: 50 }, (_, i) => `Item #${i + 1}`)
    render(() => <VSelect items={ longList } modelValue="Item #25" />)

    await open()
    const list = await screen.findByRole('listbox')
    await commands.waitStable('.v-list')
    // Focus landing in the list scrolls a second time
    await expect.poll(() => list.contains(document.activeElement)).toBe(true)

    const item = screen.getByCSS('.v-list-item--active').getBoundingClientRect()
    const box = list.getBoundingClientRect()
    const offset = Math.abs((item.top + item.height / 2) - (box.top + box.height / 2))

    expect(offset).toBeLessThan(2)
  })

  it.each(['ArrowDown', 'ArrowUp'])('should scroll by about one row per %s', async key => {
    const longList = Array.from({ length: 200 }, (_, i) => `Item #${i + 1}`)
    render(() => <VSelect items={ longList } modelValue="Item #100" />)

    await openWithKey('{ArrowDown}')()
    const list = await screen.findByRole('listbox')
    await commands.waitStable('.v-list')
    await expect.poll(() => list.contains(document.activeElement)).toBe(true)
    let settled = -1
    await expect.poll(() => settled === (settled = list.scrollTop)).toBe(true)

    const rowHeight = screen.getAllByRole('option')[0].getBoundingClientRect().height
    let previous = list.scrollTop
    let widest = 0
    for (let i = 0; i < 20; i++) {
      await userEvent.keyboard(`{${key}}`)
      widest = Math.max(widest, Math.abs(list.scrollTop - previous))
      previous = list.scrollTop
    }

    expect(widest).toBeLessThan(rowHeight + 1)
  })

  it('should not jump when stepping past subheaders and dividers', async () => {
    const grouped = [
      { type: 'subheader', title: 'Group 1' },
      ...Array.from({ length: 4 }, (_, i) => ({ title: `Item 1.${i + 1}`, value: 11 + i })),
      { type: 'divider' },
      { type: 'subheader', title: 'Group 2' },
      ...Array.from({ length: 20 }, (_, i) => ({ title: `Item 2.${i + 1}`, value: 21 + i })),
    ]
    render(() => <VSelect items={ grouped } itemValue="value" />)

    await openWithKey('{ArrowDown}')()
    const list = await screen.findByRole('listbox')
    await commands.waitStable('.v-list')
    await expect.poll(() => list.contains(document.activeElement)).toBe(true)

    const rowHeight = screen.getAllByRole('option')[0].getBoundingClientRect().height
    let previous = list.scrollTop
    let widest = 0
    for (let i = 0; i < 20; i++) {
      await userEvent.keyboard('{ArrowDown}')
      widest = Math.max(widest, Math.abs(list.scrollTop - previous))
      previous = list.scrollTop
    }

    // A row that gets measured for the first time shifts everything below it,
    // so a step can cost one row plus that correction
    expect(widest).toBeLessThan(rowHeight * 2.5)
  })

  // https://github.com/vuetifyjs/vuetify/issues/19235
  it('should update v-model when click closable chip', async () => {
    const selectedItem = ref('abc')

    render(() => (
      <VSelect
        v-model={ selectedItem.value }
        chips
        closableChips
        items={['abc', 'def']}
      />
    ))

    await userEvent.click(screen.getByTestId('close-chip'))
    expect(selectedItem.value).toBeNull()
  })

  // https://github.com/vuetifyjs/vuetify/issues/19261
  it('should not toggle v-model to null when clicking already selected item in single selection mode', async () => {
    const selectedItem = ref('abc')

    const { element } = render(() => (
      <VSelect
        v-model={ selectedItem.value }
        items={['abc', 'def']}
      />
    ))

    await userEvent.click(element)
    await commands.waitStable('.v-list')
    const options = screen.getAllByRole('option')
    expect(options).toHaveLength(2)
    await userEvent.click(options[0])
    expect(selectedItem.value).toBe('abc')
  })

  // https://github.com/vuetifyjs/vuetify/issues/18556
  // https://github.com/vuetifyjs/vuetify/issues/21205
  it('should show menu if focused and items are added when hideNoData is true"', async () => {
    const items = ref()
    render(() => <VSelect items={ items.value } hideNoData />)

    await userEvent.keyboard('{Tab}')
    expect(screen.queryByRole('listbox')).toBeNull()

    items.value = ['Foo', 'Bar']
    await nextTick()
    await expect.poll(() => screen.queryByRole('listbox')).toBeVisible()
  })

  // https://github.com/vuetifyjs/vuetify/issues/21205
  it('should not show menu if focused and items are added when hideNoData is false', async () => {
    const items = ref()
    render(() => <VSelect items={ items.value } />)

    await userEvent.keyboard('{Tab}')
    expect(screen.queryByRole('listbox')).toBeNull()

    items.value = ['Foo', 'Bar']
    await nextTick()
    await expect.poll(() => screen.queryByRole('listbox')).toBeNull()
  })

  // https://github.com/vuetifyjs/vuetify/issues/19346
  it('should not show menu when focused and existing non-empty items are changed', async () => {
    const { element, rerender } = render(VSelect, {
      props: { items: ['Foo', 'Bar'] },
    })

    await userEvent.click(element)
    await expect.poll(() => screen.queryByRole('listbox')).toBeVisible()
    await userEvent.click(screen.getAllByRole('option')[0])

    await rerender({ items: ['Foo', 'Bar', 'test', 'test 2'] })
    await expect.poll(() => screen.queryByRole('listbox')).toBeNull()
  })

  describe('reactivity', () => {
    it('adds a new item', async () => {
      const items = ref(['Foo'])
      const { element } = render(() => (
        <VSelect items={ items.value } />
      ))

      await userEvent.click(element)
      await expect.poll(() => screen.queryByRole('listbox')).toBeVisible()

      items.value.push('Bar')
      await expect.poll(() => screen.getByText('Bar')).toBeVisible()
    })

    it('removes an item', async () => {
      const items = ref(['Foo', 'Bar'])
      const { element } = render(() => (
        <VSelect items={ items.value } />
      ))

      await userEvent.click(element)
      await expect.poll(() => screen.queryByRole('listbox')).toBeVisible()

      items.value.splice(1, 1)
      await expect.element(screen.getByText('Bar')).not.toBeVisible()
    })

    it('updates an item title', async () => {
      const items = ref([{ title: 'Foo' }])
      const { element } = render(() => (
        <VSelect items={ items.value } />
      ))

      await userEvent.click(element)
      await expect.poll(() => screen.queryByRole('listbox')).toBeVisible()

      items.value[0].title = 'Bar'
      await expect.poll(() => screen.getByText('Bar')).toBeVisible()
    })

    it('adds a selection externally', async () => {
      const items = ref(['Foo', 'Bar'])
      const selection = ref(['Foo'])
      const { element } = render(() => (
        <VSelect v-model={ selection.value } items={ items.value } multiple />
      ))

      await userEvent.click(element)
      const menu = await screen.findByRole('listbox')
      await expect.element(menu).toBeVisible()

      selection.value.push('Bar')
      await expect.poll(() => screen.getAllByText('Bar')).toHaveLength(2)
      expect(getAllByRole(menu, 'option', { selected: true })).toHaveLength(2)
    })

    it('removes a selection externally', async () => {
      const items = ref(['Foo', 'Bar'])
      const selection = ref(['Foo', 'Bar'])
      const { element } = render(() => (
        <VSelect v-model={ selection.value } items={ items.value } multiple />
      ))

      await userEvent.click(element)
      const menu = await screen.findByRole('listbox')
      await expect.element(menu).toBeVisible()

      selection.value.splice(1, 1)
      await expect.poll(() => screen.getAllByText('Bar')).toHaveLength(1)
      expect(getAllByRole(menu, 'option', { selected: true })).toHaveLength(1)
    })

    it('adds a selected item', async () => {
      const items = ref(['Foo'])
      const selection = ref(['Foo'])
      const { element } = render(() => (
        <VSelect v-model={ selection.value } items={ items.value } multiple />
      ))

      await userEvent.click(element)
      const menu = await screen.findByRole('listbox')
      await expect.element(menu).toBeVisible()

      items.value.push('Bar')
      selection.value.push('Bar')
      await expect.poll(() => screen.getAllByText('Bar')).toHaveLength(2)
      expect(getAllByRole(menu, 'option', { selected: true })).toHaveLength(2)
    })

    it('should not fire @update:focus twice when clicking bottom of input', async () => {
      const onFocus = vi.fn()
      const { element } = render(() => (
        <VSelect onUpdate:focused={ onFocus } />
      ))

      await userEvent.click(element, { position: { x: 10, y: 55 } })

      expect(onFocus).toHaveBeenCalledTimes(1)
    })

    it.each([
      ['VSelect', VSelect],
      ['VAutocomplete', VAutocomplete],
      ['VCombobox', VCombobox],
    ])('%s should only emit focus changes when entering or leaving the field', async (_, Component: any) => {
      const onFocus = vi.fn()
      render(() => (
        <div>
          <Component items={ items } onUpdate:focused={ onFocus } />
          <button>Next</button>
        </div>
      ))

      await userEvent.click(screen.getByCSS('.v-field'))
      await expect.poll(() => screen.queryByRole('listbox')).toBeVisible()

      await userEvent.keyboard('{ArrowDown}')
      await expect.poll(() => screen.getAllByRole('option')[0]).toHaveFocus()
      await userEvent.keyboard('{Escape}')
      await expect.poll(() => screen.getByRole('combobox')).toHaveFocus()
      expect(onFocus.mock.calls).toEqual([[true]])

      await userEvent.keyboard('{Tab}')
      await expect.poll(() => screen.getByRole('button', { name: 'Next' })).toHaveFocus()
      expect(onFocus.mock.calls).toEqual([[true], [false]])
    })
  })

  it('should have reactive accessibility attributes', async () => {
    const { getByRole } = render(() => (
      <VSelect items={['Foo']} />
    ))

    const inputField = getByRole('combobox', { expanded: false })
    const field = inputField.closest('.v-field')!
    expect(screen.getAllByRole('combobox')).toHaveLength(1)
    expect(inputField).toHaveAttribute('aria-expanded', 'false')
    expect(inputField.getAttribute('aria-controls')).toMatch(/^menu-v-\d+/)
    expect(field).not.toHaveAttribute('aria-owns')

    await userEvent.click(inputField, { force: true })
    await commands.waitStable('.v-list')

    expect(inputField).toHaveAttribute('aria-expanded', 'true')
    expect(field).toHaveAttribute('aria-owns', inputField.getAttribute('aria-controls'))
    for (const attribute of ['role', 'aria-expanded', 'aria-haspopup', 'aria-controls']) {
      expect(field).not.toHaveAttribute(attribute)
    }

    await commands.waitStable('.v-list')
    await userEvent.click(screen.getAllByRole('option')[0])

    expect(inputField).toHaveAttribute('aria-expanded', 'false')
  })

  // https://github.com/vuetifyjs/vuetify/issues/22052
  it('should keep the checkboxes in sync with the model', async () => {
    const items = [
      { title: 'Both', value: 'both' },
      { title: 'Option A', value: 'a' },
      { title: 'Option B', value: 'b' },
    ]

    const model = ref<string[]>([])
    const selectModel = computed({
      get: () => model.value.length === 2 ? ['both'] : model.value,
      set: val => model.value = val.includes('both') ? ['a', 'b'] : val,
    })

    const { element } = render(() => (
      <VSelect
        v-model={ selectModel.value }
        items={ items }
        multiple
        itemProps={ (item: any) =>
          (selectModel.value?.includes('both') && item.value !== 'both') ? { disabled: true } : {}
        }
      />
    ))

    await userEvent.click(element)
    await commands.waitStable('.v-list')

    const options = screen.getAllByRole('option')
    expect(options).toHaveLength(3)

    await userEvent.click(screen.getAllByCSS('.v-checkbox-btn input')[1])
    await userEvent.click(screen.getAllByCSS('.v-checkbox-btn input')[2])

    await expect.poll(() => model.value).toStrictEqual(['a', 'b'])
    expect(selectModel.value).toStrictEqual(['both'])
    expect(screen.getAllByCSS('.v-checkbox-btn input')[0]).toBeChecked()
    expect(screen.getAllByCSS('.v-checkbox-btn input:checked')).toHaveLength(1)
  })

  describe('clear with backspace', () => {
    it('should clear selection in single selection mode', async () => {
      const selectedItem = ref('Item 1')

      const { element } = render(() => (
        <VSelect
          clearable
          v-model={ selectedItem.value }
          items={['Item 1', 'Item 2', 'Item 3']}
        />
      ))

      expect(selectedItem.value).toBe('Item 1')

      await userEvent.click(element)
      await userEvent.keyboard('{Backspace}')

      expect(selectedItem.value).toBeNull()
    })

    it('should clear selection in multiple selection mode', async () => {
      const selectedItems = ref(['Item 1', 'Item 2'])

      const { element } = render(() => (
        <VSelect
          clearable
          v-model={ selectedItems.value }
          items={['Item 1', 'Item 2', 'Item 3']}
          multiple
        />
      ))

      expect(selectedItems.value).toHaveLength(2)

      await userEvent.click(element)
      await userEvent.keyboard('{Backspace}')

      expect(selectedItems.value).toHaveLength(0)
    })

    it('should open menu with openOnClear prop', async () => {
      const selectedItem = ref('Item 1')

      const { element } = render(() => (
        <VSelect
          clearable
          v-model={ selectedItem.value }
          items={['Item 1', 'Item 2', 'Item 3']}
          openOnClear
        />
      ))

      expect(selectedItem.value).toBe('Item 1')
      expect(screen.queryByRole('listbox')).toBeNull()

      await userEvent.click(element)
      await userEvent.keyboard('{Backspace}')

      expect(selectedItem.value).toBeNull()
      await expect.poll(() => screen.queryByRole('listbox')).toBeVisible()
    })

    it('should not clear in readonly mode', async () => {
      const selectedItem = ref('Item 1')

      const { element } = render(() => (
        <VSelect
          clearable
          v-model={ selectedItem.value }
          items={['Item 1', 'Item 2', 'Item 3']}
          readonly
        />
      ))

      expect(selectedItem.value).toBe('Item 1')

      await userEvent.click(element)
      await userEvent.keyboard('{Backspace}')

      expect(selectedItem.value).toBe('Item 1')
    })
  })

  describe('native form submission', () => {
    const items = [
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
          <VSelect
            name="select"
            items={ items }
            modelValue={ items[0] }
          />
          <button type="submit">Submit</button>
        </form>
      ))

      const submitButton = screen.getByRole('button', { name: 'Submit' })
      await userEvent.click(submitButton)

      expect(submittedData).not.toBeNull()
      expect(submittedData!.get('select')).toBe('1')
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
          <VSelect
            multiple
            name="select"
            items={ items }
            modelValue={[items[0], items[1]]}
          />
          <button type="submit">Submit</button>
        </form>
      ))

      const submitButton = screen.getByRole('button', { name: 'Submit' })
      await userEvent.click(submitButton)

      expect(submittedData).not.toBeNull()
      const select = submittedData!.getAll('select')
      expect(select).toHaveLength(2)
      expect(select).toContain('1')
      expect(select).toContain('2')
    })
  })

  describe('menu-header and menu-footer slots', () => {
    it('should render menu-header and menu-footer slots', async () => {
      const { element } = render(() => (
        <VSelect menu items={['Item #1', 'Item #2']}>
          {{
            'menu-header': () => (
              <div data-testid="header-content">My Header</div>
            ),
            'menu-footer': () => (
              <div data-testid="footer-content">My Footer</div>
            ),
          }}
        </VSelect>
      ))

      await userEvent.click(element)
      await commands.waitStable('.v-list')

      await expect.poll(() => screen.queryByTestId('header-content')).toHaveTextContent('My Header')
      await expect.poll(() => screen.queryByTestId('footer-content')).toHaveTextContent('My Footer')
    })

    it('should reach the header and footer when the list is empty', async () => {
      render(() => (
        <VSelect items={[]} multiple>
          {{
            'menu-header': () => (
              <div><button data-testid="header-btn">Header</button></div>
            ),
            'menu-footer': () => (
              <div><button data-testid="footer-btn">Footer</button></div>
            ),
          }}
        </VSelect>
      ))

      await userEvent.keyboard('{Tab}{ArrowDown}')
      await commands.waitStable('.v-list')

      await expect.poll(() => screen.getByTestId('header-btn')).toHaveFocus()

      await userEvent.keyboard('{Tab}')
      await expect.poll(() => screen.getByTestId('footer-btn')).toHaveFocus()
    })

    it('should navigate freely between interactive elements with Tab', async () => {
      render(() => (
        <VSelect items={ Array.from({ length: 20 }, (_, i) => `Item #${i + 1}`) }>
          {{
            'menu-header': () => (
              <div>
                <VTextField data-testid="textfield-1" placeholder="Search..." />
              </div>
            ),
            'menu-footer': () => (
              <div class="d-flex justify-between">
                <button data-testid="button-1">Button 1</button>
                <button data-testid="button-2">Button 2</button>
              </div>
            ),
          }}
        </VSelect>
      ))

      await userEvent.keyboard('{Tab}{ArrowDown}')
      await commands.waitStable('.v-list')

      const menu = await screen.findByRole('listbox')
      await expect.element(menu).toBeVisible()

      await waitFor(() => {
        expect(screen.getAllByRole('option').at(0)).toHaveFocus()
      }, { timeout: 3000 })

      await wait(400)
      await userEvent.keyboard('{Tab}')
      expect(screen.getByTestId('button-1')).toHaveFocus()

      await userEvent.keyboard('{Tab}')
      expect(screen.getByTestId('button-2')).toHaveFocus()

      // Tab past footer closes menu
      await userEvent.keyboard('{Tab}')
      await expect.poll(() => screen.queryByRole('listbox')).toBeNull()
    })
  })

  // https://github.com/vuetifyjs/vuetify/issues/22697
  it('should not steal focus from another input when menu closes', async () => {
    render(() => (
      <div>
        <VTextField label="Text" data-testid="textfield" />
        <VSelect label="Select" items={['Item 1', 'Item 2']} />
      </div>
    ))

    await userEvent.keyboard('{Tab}{Tab}{ArrowDown}')
    await commands.waitStable('.v-list')

    await waitFor(() => {
      expect(screen.getAllByRole('option').at(0)).toHaveFocus()
    }, { timeout: 3000 })

    const textfield = screen.getByTestId('textfield')
    await userEvent.click(textfield)

    await expect.poll(() => screen.queryByRole('listbox')).toBeNull()
    await wait(300)

    expect(textfield.querySelector('input')).toHaveFocus()
    expect(screen.getByCSS('.v-select .v-field')).not.toHaveClass('v-field--focused')
  })

  it('should reference the label from input and listbox only when it is rendered', async () => {
    render(() => (
      <div>
        <VSelect items={ items } aria-label="Unlabeled" menu />
        <VSelect items={ items } label="Labeled" menu />
      </div>
    ))

    await expect.poll(() => screen.queryAllByRole('listbox')).toHaveLength(2)

    const [unlabeled, labeled] = screen.getAllByRole('combobox')
    expect(unlabeled).not.toHaveAttribute('aria-labelledby')
    expect(labeled).toHaveAttribute('aria-labelledby')

    const references = [...document.querySelectorAll('[aria-labelledby]')]
    expect(references).toHaveLength(2)
    for (const element of references) {
      expect(document.getElementById(element.getAttribute('aria-labelledby')!)).toHaveTextContent('Labeled')
    }
  })

  it('should release focus on a single click outside on a non-focusable area', async () => {
    render(() => (
      <div>
        <div data-testid="outside" style="height: 40px">Outside</div>
        <VSelect label="Select" items={['Item 1', 'Item 2']} />
      </div>
    ))

    await userEvent.keyboard('{Tab}{ArrowDown}')
    await commands.waitStable('.v-list')
    await waitFor(() => expect(screen.getAllByRole('option').at(0)).toHaveFocus(), { timeout: 3000 })

    await userEvent.click(screen.getByTestId('outside'))

    await expect.poll(() => screen.queryByRole('listbox')).toBeNull()
    await wait(300)

    // focus must not bounce back to the field
    expect(screen.getByCSS('.v-select .v-field')).not.toHaveClass('v-field--focused')
  })

  it('should keep menu open and repair focus when the focused item is removed', async () => {
    const menu = ref(false)
    render(() => (
      <VSelect
        v-model:menu={ menu.value }
        items={ Array.from({ length: 50 }, (_, i) => `Item ${i + 1}`) }
      />
    ))

    await userEvent.keyboard('{Tab}{ArrowDown}')
    await commands.waitStable('.v-list')
    await waitFor(() => expect(screen.getAllByRole('option').at(0)).toHaveFocus(), { timeout: 3000 })
    expect(menu.value).toBe(true)

    // The focused option is removed (virtual-scroll recycle or async items reload);
    // focus falls to <body> and the menu would close.
    screen.getAllByRole('option')[0].remove()
    await wait(300)

    // Repaired: focus returns into the menu content and the menu stays open.
    expect(menu.value).toBe(true)
    expect(screen.getByRole('listbox').contains(document.activeElement)).toBe(true)
  })

  describe('focus on open', () => {
    beforeEach(() => commands.setReduceMotionDisabled())

    afterEach(() => commands.setReduceMotionEnabled())

    it('should not focus the first item when opened with a pointer', async () => {
      render(() => (
        <VSelect
          items={ items }
          transition="fade-transition" // custom transition
        />
      ))

      await userEvent.click(screen.getByCSS('.v-select'))
      await commands.waitStable('.v-list')
      await wait(400)

      expect(document.activeElement?.closest('.v-list-item')).toBeNull()
    })
  })

  describe('virtual list with selection', () => {
    const manyItems = Array.from({ length: 1000 }, (_, i) => i)

    beforeEach(() => commands.setReduceMotionDisabled())

    afterEach(() => commands.setReduceMotionEnabled())

    it('should open near the selected item on click', async () => {
      render(() => (
        <VSelect items={ manyItems } modelValue={ 100 } />
      ))

      await userEvent.click(screen.getByCSS('.v-select'))
      await commands.waitStable('.v-list')

      await expect.poll(() => screen.getAllByRole('option')
        .map(el => el.textContent))
        .toContain('100')

      const target = screen.getAllByRole('option').find(el => el.textContent === '100')!
      await userEvent.click(target) // actual visibility test; workaround for vitest limitation
    })

    it('should not scroll to the selected item with no-auto-scroll', async () => {
      render(() => (
        <VSelect items={ manyItems } modelValue={ 100 } noAutoScroll />
      ))

      await userEvent.tab()
      await userEvent.keyboard('{Enter}')
      await commands.waitStable('.v-list')

      expect(screen.getAllByRole('option').map(el => el.textContent)).not.toContain('100')
      expect(screen.getByCSS('.v-select__content .v-list').scrollTop).toBe(0)
    })

    it('should not scroll to the selected item with no-auto-scroll on click', async () => {
      render(() => (
        <VSelect items={ manyItems } modelValue={ 500 } noAutoScroll />
      ))

      await userEvent.click(screen.getByCSS('.v-select'))
      await commands.waitStable('.v-list')

      expect(screen.getAllByRole('option').map(el => el.textContent)).not.toContain('500')
      expect(screen.getByCSS('.v-select__content .v-list').scrollTop).toBe(0)
    })

    it('should not jump to selected on ArrowDown open with no-auto-scroll', async () => {
      render(() => (
        <VSelect items={ manyItems } modelValue={ 500 } noAutoScroll />
      ))

      await userEvent.tab()
      await userEvent.keyboard('{ArrowDown}')
      await commands.waitStable('.v-list')

      await expect.poll(() => document.activeElement?.textContent?.trim()).toBe('0')
      expect(screen.getAllByRole('option').map(el => el.textContent)).not.toContain('500')
      expect(screen.getByCSS('.v-select__content .v-list').scrollTop).toBe(0)
    })

    it('should not jump to selected on ArrowUp open with no-auto-scroll', async () => {
      render(() => (
        <VSelect items={ manyItems } modelValue={ 500 } noAutoScroll />
      ))

      await userEvent.tab()
      await userEvent.keyboard('{ArrowUp}')
      await commands.waitStable('.v-list')

      await expect.poll(() => document.activeElement?.textContent?.trim()).toBe('999')
      expect(screen.getAllByRole('option').map(el => el.textContent)).not.toContain('500')
    })

    it('should move arrows from the selected item after Enter open', async () => {
      render(() => (
        <VSelect items={ manyItems } modelValue={ 100 } />
      ))

      await userEvent.tab()
      await userEvent.keyboard('{Enter}')
      await commands.waitStable('.v-list')

      await expect.poll(() => screen.getAllByRole('option')
        .map(el => el.textContent))
        .toContain('100')

      await expect.poll(() => document.activeElement?.textContent?.trim()).toBe('100')

      await userEvent.keyboard('{ArrowDown}')
      expect(document.activeElement?.textContent?.trim()).toBe('101')

      await userEvent.keyboard('{ArrowUp}')
      expect(document.activeElement?.textContent?.trim()).toBe('100')

      await userEvent.keyboard('{ArrowUp}')
      expect(document.activeElement?.textContent?.trim()).toBe('99')
    })

    it('should open with ArrowDown onto the selected item', async () => {
      render(() => (
        <VSelect items={ manyItems } modelValue={ 100 } />
      ))

      await userEvent.tab()
      await userEvent.keyboard('{ArrowDown}')
      await commands.waitStable('.v-list')

      await expect.poll(() => screen.getAllByRole('option')
        .map(el => el.textContent))
        .toContain('101')

      await expect.poll(() => document.activeElement?.textContent?.trim()).toBe('100')

      await userEvent.keyboard('{ArrowDown}')
      await expect.poll(() => document.activeElement?.textContent?.trim()).toBe('101')
    })

    it('should open with ArrowUp onto the selected item', async () => {
      render(() => (
        <VSelect items={ manyItems } modelValue={[300, 555, 992]} multiple />
      ))

      await userEvent.tab()
      await userEvent.keyboard('{ArrowUp}')
      await commands.waitStable('.v-list')

      await expect.poll(() => screen.getAllByRole('option')
        .map(el => el.textContent))
        .toContain('300')

      await expect.poll(() => document.activeElement?.textContent?.trim()).toBe('300')

      await userEvent.keyboard('{ArrowUp}')
      await expect.poll(() => document.activeElement?.textContent?.trim()).toBe('299')
    })

    it('should wrap ArrowUp from first item to last of the full list', async () => {
      const items = Array.from({ length: 50 }, (_, i) => `Item ${i}`)

      render(() => (
        <VSelect items={ items } />
      ))

      await userEvent.tab()
      await userEvent.keyboard('{ArrowDown}')
      await commands.waitStable('.v-list')
      await expect.poll(() => document.activeElement?.textContent?.trim()).toBe('Item 0')

      await userEvent.keyboard('{ArrowUp}')
      await expect.poll(() => document.activeElement?.textContent?.trim()).toBe('Item 49')

      const viewport = screen.getByCSS('.v-overlay__content')
      const active = document.activeElement as HTMLElement
      const viewRect = viewport.getBoundingClientRect()
      const activeRect = active.getBoundingClientRect()
      expect(activeRect.bottom).toBeGreaterThan(viewRect.top)
      expect(activeRect.top).toBeLessThan(viewRect.bottom)
    })

    it('should open with ArrowUp onto the last item when empty', async () => {
      const items = Array.from({ length: 50 }, (_, i) => `Item ${i}`)

      render(() => (
        <VSelect items={ items } />
      ))

      await userEvent.tab()
      await userEvent.keyboard('{ArrowUp}')
      await commands.waitStable('.v-list')

      await expect.poll(() => document.activeElement?.textContent?.trim()).toBe('Item 49')
    })

    it('should wrap and Home/End across subheaders', async () => {
      const items = [
        { type: 'subheader', title: 'Group 1' },
        { title: 'Item 1.1', value: 11 },
        { title: 'Item 1.2', value: 12 },
        { type: 'divider' },
        { type: 'subheader', title: 'Group 2' },
        ...Array.from({ length: 30 }, (_, i) => ({ title: `Item 2.${i + 1}`, value: 20 + i })),
      ]

      render(() => (
        <VSelect items={ items } itemTitle="title" itemValue="value" />
      ))

      await userEvent.tab()
      await userEvent.keyboard('{Enter}')
      await commands.waitStable('.v-list')

      await expect.poll(() => screen.getAllByRole('option').map(el => el.textContent?.trim()))
        .toContain('Item 1.1')
      await userEvent.keyboard('{Home}')
      await expect.poll(() => document.activeElement?.textContent?.trim()).toBe('Item 1.1')

      await userEvent.keyboard('{ArrowUp}')
      await expect.poll(() => document.activeElement?.textContent?.trim()).toBe('Item 2.30')

      await userEvent.keyboard('{Home}')
      await expect.poll(() => document.activeElement?.textContent?.trim()).toBe('Item 1.1')

      await userEvent.keyboard('{End}')
      await expect.poll(() => document.activeElement?.textContent?.trim()).toBe('Item 2.30')
    })

    it('should follow typeahead with list focus while the menu is open', async () => {
      render(() => (
        <VSelect items={ manyItems } multiple />
      ))

      await userEvent.tab()
      await userEvent.keyboard('{Enter}')
      await commands.waitStable('.v-list')

      await userEvent.keyboard('9')
      await expect.poll(() => document.activeElement?.textContent?.trim()).toBe('9')

      await userEvent.keyboard('9')
      await expect.poll(() => document.activeElement?.textContent?.trim()).toBe('99')
    })

    it('should keep the scroll position continuous while arrowing down', async () => {
      render(() => (
        <VSelect items={ manyItems } />
      ))

      await userEvent.tab()
      await userEvent.keyboard('{ArrowDown}')
      await commands.waitStable('.v-list')
      await expect.poll(() => document.activeElement?.textContent?.trim()).toBe('0')

      const list = screen.getByCSS('.v-list')
      let previous = list.scrollTop
      for (let i = 1; i < 30; i++) {
        await userEvent.keyboard('{ArrowDown}')
        await expect.poll(() => document.activeElement?.textContent?.trim()).toBe(String(i))
        expect(list.scrollTop - previous).toBeLessThan(list.clientHeight)
        previous = list.scrollTop
      }
    })

    it('should not fight the user scrolling when items include a divider', async () => {
      const dividedItems = [
        'item-1', 'item-2', 'item-3',
        { type: 'divider' },
        'item-4', 'item-5', 'item-6', 'item-7', 'item-8', 'item-9', 'item-10', 'item-11', 'item-12',
      ]
      const selection = ref('item-6')

      render(() => (
        <VSelect items={ dividedItems } modelValue={ selection.value } />
      ))

      for (const item of ['item-6', 'item-10']) {
        selection.value = item

        await userEvent.click(screen.getByCSS('.v-select'))
        await commands.waitStable('.v-list')

        await expect.poll(() => document.activeElement?.textContent?.trim()).toBe(item)

        const list = screen.getByCSS('.v-select__content .v-list')
        const userScrollTop = list.scrollTop - 100
        list.scrollTop = userScrollTop
        await wait(200)

        expect(list.scrollTop).toBe(userScrollTop)

        await userEvent.keyboard('{Escape}')
        await wait(200)
      }
    })

    it('should not leave blank space below the last item when dividers are present', async () => {
      const items = Array.from({ length: 300 }, (_, i) => (
        i % 5 === 4 ? { type: 'divider' } : { title: `Item ${i}`, value: i }
      ))

      render(() => (
        <VSelect items={ items } itemTitle="title" itemValue="value" />
      ))

      await userEvent.click(screen.getByCSS('.v-select'))
      const list = await screen.findByRole('listbox')
      await commands.waitStable('.v-list')

      const rowHeight = screen.getAllByRole('option')[0].getBoundingClientRect().height
      let widest = 0
      for (let top = 100; top <= 2000; top += 100) {
        list.scrollTop = top
        await commands.waitStable('.v-list')

        const last = screen.getAllByRole('option').at(-1)!
        widest = Math.max(widest, list.getBoundingClientRect().bottom - last.getBoundingClientRect().bottom)
      }

      // 1px dividers estimated at item height push the last row above the fold
      expect(widest).toBeLessThan(20)
      // ...and once measured, they must not become the estimate for unmeasured items
      expect(list.scrollHeight).toBeGreaterThan(240 * rowHeight)
    })
  })

  it('should close its menu when clicking another field inside a dialog', async () => {
    const dialog = ref(true)
    render(() => (
      <VDialog v-model={ dialog.value }>
        <div>
          <VTextField data-testid="other-field" label="Other" />
          <VSelect items={ items } label="Age" />
        </div>
      </VDialog>
    ))

    const select = screen.getByCSS('.v-select')
    await userEvent.click(select)
    await expect.poll(() => select).toHaveClass('v-select--active-menu')

    await userEvent.click(screen.getByTestId('other-field'))
    await expect.poll(() => select).not.toHaveClass('v-select--active-menu')
  })

  it('should stay focused after selecting an item inside a dialog or a menu', async () => {
    render(() => (
      <VDialog modelValue>
        <VCard>
          <VSelect data-testid="dialog-select" items={ items } />
          <VBtn data-testid="filter-btn">
            Filter
            <VMenu activator="parent" closeOnContentClick={ false }>
              <VCard>
                <VSelect data-testid="menu-select" items={ items } />
              </VCard>
            </VMenu>
          </VBtn>
        </VCard>
      </VDialog>
    ))

    async function selectAndExpectFocus (select: HTMLElement) {
      await userEvent.click(select)
      await expect.poll(() => screen.queryAllByRole('option')[2]).toBeVisible()
      await userEvent.click(screen.getAllByRole('option')[2])

      await expect.poll(() => screen.queryByRole('listbox')).toBeNull()
      await expect.poll(() => select.querySelector('input[type="text"]')).toHaveFocus()
      await expect.poll(() => select).toHaveClass('v-input--focused')
    }

    await selectAndExpectFocus(screen.getByTestId('dialog-select'))

    await userEvent.click(screen.getByTestId('filter-btn'))
    await selectAndExpectFocus(await screen.findByTestId('menu-select'))
  })

  describe('item:added / item:removed', () => {
    it('should emit when selecting and deselecting multiple items', async () => {
      const added = vi.fn()
      const removed = vi.fn()
      const model = ref<string[]>([])
      const selectItems = ['California', 'Colorado', 'Florida']

      render(() => (
        <VSelect
          items={ selectItems }
          multiple
          chips
          closableChips
          modelValue={ model.value }
          onUpdate:modelValue={ val => model.value = val as string[] }
          onItem:added={ added }
          onItem:removed={ removed }
        />
      ))

      await userEvent.click(screen.getByCSS('.v-select'))
      await commands.waitStable('.v-list')
      await userEvent.click(screen.getAllByRole('option')[0])

      expect(added).toHaveBeenCalledTimes(1)
      expect(added.mock.calls[0][0]).toMatchObject({ title: 'California', value: 'California', raw: 'California' })
      expect(removed).not.toHaveBeenCalled()

      await userEvent.click(screen.getAllByTestId('close-chip')[0])
      expect(removed).toHaveBeenCalledTimes(1)
      expect(removed.mock.calls[0][0]).toMatchObject({ title: 'California', value: 'California', raw: 'California' })
    })

    it('should emit removed for each item on clear', async () => {
      const removed = vi.fn()
      const model = ref(['California', 'Colorado'])
      const selectItems = ['California', 'Colorado', 'Florida']

      render(() => (
        <VSelect
          items={ selectItems }
          multiple
          clearable
          modelValue={ model.value }
          onUpdate:modelValue={ val => model.value = val as string[] }
          onItem:removed={ removed }
        />
      ))

      await userEvent.click(screen.getByCSS('.v-field__clearable'))
      expect(removed).toHaveBeenCalledTimes(2)
    })
  })

  describe.each([
    ['VSelect', VSelect],
    ['VAutocomplete', VAutocomplete],
    ['VCombobox', VCombobox],
  ])('%s list scrolling', (_, Component: any) => {
    async function openList (length: number) {
      render(() => (
        <div style="height: 3000px">
          <Component items={ Array.from({ length }, (_, index) => `Item ${index}`) } />
        </div>
      ))

      await userEvent.click(screen.getByCSS('.v-field'))
      await commands.waitStable('.v-list')
      return page.getByRole('listbox')
    }

    it('should not scroll the page when the list reaches its end', async () => {
      const list = await openList(30)
      list.element().scrollTo(0, list.element().scrollHeight)
      await userEvent.hover(list)
      const pageTop = window.scrollY

      await userEvent.wheel(list, { delta: { y: 300 } })
      await wait(300)
      expect(window.scrollY).toBe(pageTop)
    })

    it('should scroll the page when the list has nothing to scroll', async () => {
      const list = await openList(3)
      await userEvent.hover(list)
      const pageTop = window.scrollY

      await userEvent.wheel(list, { delta: { y: 50 } })
      await expect.poll(() => window.scrollY).toBeGreaterThan(pageTop)
    })
  })

  showcase({ stories })
})
