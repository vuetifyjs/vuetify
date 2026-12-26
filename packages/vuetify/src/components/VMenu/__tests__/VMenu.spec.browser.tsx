// Components
import { VMenu } from '../VMenu'
import { VAutocomplete } from '@/components/VAutocomplete'
import { VBtn } from '@/components/VBtn'
import { VCard } from '@/components/VCard'
import { VDialog } from '@/components/VDialog'
import { VList, VListItem, VListItemTitle } from '@/components/VList'
import { VOverlay } from '@/components/VOverlay'
import { VSheet } from '@/components/VSheet'
import { VTab, VTabs } from '@/components/VTabs'
import { VTextarea } from '@/components/VTextarea'
import { VTextField } from '@/components/VTextField'
import { VTooltip } from '@/components/VTooltip'
import { VWindow, VWindowItem } from '@/components/VWindow'

// Utilities
import { commands, render, screen, touch, userEvent, wait } from '@test'
import { mergeProps, nextTick, ref } from 'vue'

describe('VMenu', () => {
  describe('open-on-focus with template activator', () => {
    beforeEach(() => commands.setFocusEmulationDisabled())

    afterEach(() => commands.setFocusEmulationEnabled())

    it('should stay open across multiple clicks inside the content', async () => {
      render(() => (
        <VMenu openOnFocus closeOnContentClick={ false }>
          {{
            activator: ({ props }: any) => <VTextField { ...props } data-testid="field" placeholder="Click on me" />,
            default: () => (
              <VSheet class="pa-3" data-testid="menu-content">
                <button data-testid="inner-btn">Inner</button>
                <div data-testid="empty-region" style="height: 40px;">Empty</div>
              </VSheet>
            ),
          }}
        </VMenu>
      ))

      const input = screen.getByCSS('[data-testid="field"] input')
      await userEvent.click(input)
      await wait(400)
      await expect.poll(() => screen.queryByTestId('menu-content')).toBeVisible()

      input.blur()
      await wait(500)
      expect(screen.queryByTestId('menu-content')).toBeVisible()

      const innerBtn = screen.getByTestId('inner-btn')
      innerBtn.focus()
      await wait(50)
      innerBtn.blur()
      await wait(500)

      expect(screen.queryByTestId('menu-content')).toBeVisible()
    })
  })

  it('should keep the activator name when open', async () => {
    render(() => (
      <VMenu>
        {{
          activator: ({ props }: any) => <VBtn { ...props }>Actions</VBtn>,
          default: () => <VList items={['Edit', 'Delete']} />,
        }}
      </VMenu>
    ))

    await userEvent.click(screen.getByRole('button', { name: 'Actions' }))
    await expect.poll(() => screen.queryByText('Edit')).toBeVisible()
    expect(screen.getByRole('button', { expanded: true })).toHaveAccessibleName('Actions')
  })

  it('should return focus to the activator on Escape', async () => {
    render(() => (
      <VTextField data-testid="field" placeholder="Click or focus">
        <VMenu activator="parent" closeOnContentClick={ false }>
          <VSheet class="pa-3" data-testid="menu-content">
            <p>Non-form content</p>
          </VSheet>
        </VMenu>
      </VTextField>
    ))

    const input = screen.getByCSS('[data-testid="field"] input')
    await userEvent.click(input)
    await expect.poll(() => screen.queryByTestId('menu-content')).toBeVisible()

    await userEvent.keyboard('{Escape}')
    await expect.poll(() => screen.queryByTestId('menu-content')).toBeNull()

    expect(document.activeElement).toBe(input)
  })

  it('should return focus to an activator inside a dialog after clicking an item', async () => {
    render(() => (
      <VDialog modelValue>
        <VCard>
          <VBtn data-testid="btn">
            Open
            <VMenu activator="parent">
              <VList>
                <VListItem data-testid="item" link>Item</VListItem>
              </VList>
            </VMenu>
          </VBtn>
        </VCard>
      </VDialog>
    ))

    const btn = screen.getByTestId('btn')
    await userEvent.click(btn)
    await expect.poll(() => screen.queryByTestId('item')).toBeVisible()

    await userEvent.click(screen.getByTestId('item'))
    await expect.poll(() => screen.queryByTestId('item')).toBeNull()

    expect(document.activeElement).toBe(btn)
  })

  it('should return focus to an activator inside another menu when closed by v-model', async () => {
    const inner = ref(false)
    render(() => (
      <VBtn data-testid="outer">
        Outer
        <VMenu activator="parent" closeOnContentClick={ false }>
          <VCard>
            <VBtn data-testid="inner">
              Inner
              <VMenu v-model={ inner.value } activator="parent" closeOnContentClick={ false }>
                <VCard>
                  <VBtn data-testid="apply" onClick={ () => inner.value = false }>Apply</VBtn>
                </VCard>
              </VMenu>
            </VBtn>
          </VCard>
        </VMenu>
      </VBtn>
    ))

    await userEvent.click(screen.getByTestId('outer'))
    await userEvent.click(await screen.findByTestId('inner'))
    await userEvent.click(await screen.findByTestId('apply'))

    await expect.poll(() => screen.queryByTestId('apply')).toBeNull()
    await expect.poll(() => screen.getByTestId('inner')).toHaveFocus()
  })

  it('should capture focus on Tab when the activator has a tooltip', async () => {
    render(() => (
      <>
        <VMenu>
          {{
            activator: ({ props: menuProps }: any) => (
              <VTooltip text="Actions">
                {{
                  activator: ({ props: tooltipProps }: any) => (
                    <VBtn { ...mergeProps(menuProps, tooltipProps) } data-testid="activator">Open</VBtn>
                  ),
                }}
              </VTooltip>
            ),
            default: () => <VBtn data-testid="first">First</VBtn>,
          }}
        </VMenu>
        <VBtn>After</VBtn>
      </>
    ))

    await userEvent.tab()
    await expect.poll(() => screen.getByTestId('activator')).toHaveFocus()
    await expect.poll(() => screen.getByText('Actions')).toBeVisible()
    await userEvent.keyboard('{Enter}')
    await expect.poll(() => screen.getByTestId('first')).toBeVisible()

    await userEvent.keyboard('{Tab}')
    await expect.poll(() => screen.getByTestId('first')).toHaveFocus()
  })

  it('should move focus within a menu opened from a dialog on Tab', async () => {
    render(() => (
      <VDialog modelValue>
        <VCard>
          <VTextField data-testid="field" />
          <VBtn data-testid="btn">
            Open
            <VMenu activator="parent" closeOnContentClick={ false }>
              <VCard>
                <VBtn data-testid="first">First</VBtn>
                <VBtn data-testid="second">Second</VBtn>
              </VCard>
            </VMenu>
          </VBtn>
        </VCard>
      </VDialog>
    ))

    await userEvent.click(screen.getByTestId('btn'))
    const first = await screen.findByTestId('first')
    await expect.poll(() => first).toBeVisible()
    first.focus()

    await userEvent.keyboard('{Tab}')
    await expect.poll(() => screen.getByTestId('second')).toHaveFocus()
  })

  it('should close when Tab exits the content with no next focusable element', async () => {
    const model = ref(false)
    render(() => (
      <VBtn data-testid="btn">
        Open
        <VMenu v-model={ model.value } activator="parent" closeOnContentClick={ false }>
          <VSheet class="pa-3" data-testid="menu-content">
            <button data-testid="only-button">Only</button>
          </VSheet>
        </VMenu>
      </VBtn>
    ))

    await userEvent.click(screen.getByTestId('btn'))
    await expect.poll(() => screen.queryByTestId('menu-content')).toBeVisible()

    screen.getByTestId('only-button').focus()
    await userEvent.keyboard('{Tab}')
    await wait(60)

    expect(model.value).toBe(false)
  })

  it('should not prevent Enter on an input inside menu content', async () => {
    const onEnter = vi.fn()
    render(() => (
      <VBtn data-testid="btn">
        Open
        <VMenu activator="parent" closeOnContentClick={ false }>
          <VSheet class="pa-3">
            <input data-testid="menu-input" />
          </VSheet>
        </VMenu>
      </VBtn>
    ))

    await userEvent.click(screen.getByTestId('btn'))
    await wait(150)

    const input = screen.getByTestId('menu-input')
    input.addEventListener('keydown', (e: KeyboardEvent) => {
      if (e.key === 'Enter') onEnter(e.defaultPrevented)
    })
    input.focus()
    await wait(50)
    expect(document.activeElement).toBe(input)

    await userEvent.keyboard('{Enter}')

    expect(onEnter).toHaveBeenCalledWith(false)
  })

  it('should not prevent Enter on a textarea inside menu content', async () => {
    const onEnter = vi.fn()
    render(() => (
      <VBtn data-testid="btn">
        Open
        <VMenu activator="parent" closeOnContentClick={ false }>
          <VSheet class="pa-3">
            <textarea data-testid="menu-textarea" />
          </VSheet>
        </VMenu>
      </VBtn>
    ))

    await userEvent.click(screen.getByTestId('btn'))
    await wait(150)

    const textarea = screen.getByTestId('menu-textarea')
    textarea.addEventListener('keydown', (e: KeyboardEvent) => {
      if (e.key === 'Enter') onEnter(e.defaultPrevented)
    })
    textarea.focus()
    await wait(50)
    expect(document.activeElement).toBe(textarea)

    await userEvent.keyboard('{Enter}')

    expect(onEnter).toHaveBeenCalledWith(false)
  })

  it('should not prevent Enter on a button inside menu content', async () => {
    const onClick = vi.fn()
    render(() => (
      <VBtn data-testid="btn">
        Open
        <VMenu activator="parent" closeOnContentClick={ false }>
          <VSheet class="pa-3">
            <button data-testid="menu-action" onClick={ onClick }>OK</button>
          </VSheet>
        </VMenu>
      </VBtn>
    ))

    await userEvent.click(screen.getByTestId('btn'))
    await wait(150)

    const action = screen.getByTestId('menu-action')
    action.focus()
    await wait(50)
    expect(document.activeElement).toBe(action)

    await userEvent.keyboard('{Enter}')

    expect(onClick).toHaveBeenCalledTimes(1)
  })

  it('should capture focus into a VTextarea inside menu content', async () => {
    render(() => (
      <VBtn data-testid="btn">
        Open
        <VMenu activator="parent" closeOnContentClick={ false }>
          <VSheet class="pa-3" width="280">
            <VTextField label="Title" />
            <VTextarea data-testid="notes" label="Notes" rows={ 3 } />
          </VSheet>
        </VMenu>
      </VBtn>
    ))

    await userEvent.click(screen.getByTestId('btn'))
    await wait(50)

    const textarea = screen.getByCSS('[data-testid="notes"] textarea')
    textarea.focus()
    expect(document.activeElement).toBe(textarea)

    await userEvent.keyboard('hello')

    expect(textarea).toHaveValue('hello')
  })

  it('should capture focus into a VList when tabbing into an open-on-focus button', async () => {
    render(() => (
      <div>
        <button data-testid="before">before</button>
        <VBtn data-testid="btn">
          Open
          <VMenu activator="parent" openOnFocus closeOnContentClick={ false }>
            <VList data-testid="menu-list">
              <VListItem data-testid="item-1" link>Item 1</VListItem>
              <VListItem link>Item 2</VListItem>
            </VList>
          </VMenu>
        </VBtn>
        <button data-testid="after">after</button>
      </div>
    ))

    screen.getByTestId('before').focus()
    await userEvent.keyboard('{Tab}')
    await wait(50)

    await expect.poll(() => screen.queryByTestId('menu-list')).toBeVisible()
  })

  it('should not reopen via open-on-focus after click-outside', async () => {
    const model = ref(false)
    render(() => (
      <div>
        <button data-testid="before">before</button>
        <VBtn data-testid="btn">
          Open
          <VMenu
            v-model={ model.value }
            activator="parent"
            openOnFocus
            closeOnContentClick={ false }
          >
            <VList data-testid="menu-list">
              <VListItem link>Item 1</VListItem>
            </VList>
          </VMenu>
        </VBtn>
        <div data-testid="outside" style="padding: 24px;">outside</div>
      </div>
    ))

    screen.getByTestId('before').focus()
    await userEvent.keyboard('{Tab}')
    await wait(400)
    await expect.poll(() => model.value).toBe(true)

    await userEvent.click(screen.getByTestId('outside'))
    await wait(300)
    expect(model.value).toBe(false)

    await wait(200)
    expect(model.value).toBe(false)
  })

  it('should not return focus to the activator when Tab moves focus to the next element', async () => {
    const model = ref(false)
    render(() => (
      <div>
        <button data-testid="before">before</button>
        <VBtn data-testid="btn">
          Open
          <VMenu
            v-model={ model.value }
            activator="parent"
            openOnFocus
            captureFocus={ false }
            closeOnContentClick={ false }
          >
            <VSheet class="pa-3" data-testid="menu-content">No focusable content</VSheet>
          </VMenu>
        </VBtn>
        <button data-testid="after">after</button>
      </div>
    ))

    screen.getByTestId('before').focus()
    await userEvent.keyboard('{Tab}')
    await wait(400)

    const btn = screen.getByTestId('btn')
    const after = screen.getByTestId('after')
    await expect.poll(() => model.value).toBe(true)
    expect(document.activeElement).toBe(btn)

    await userEvent.keyboard('{Tab}')
    await wait(300)

    expect(model.value).toBe(false)
    expect(document.activeElement).toBe(after)
  })

  it('should stay closed when @keydown.enter handler closes the menu from inside a text field', async () => {
    const model = ref(false)
    render(() => (
      <VMenu v-model={ model.value } closeOnContentClick={ false }>
        {{
          activator: ({ props }: any) => <VBtn { ...props } data-testid="btn">Menu</VBtn>,
          default: () => (
            <VSheet class="pa-3" width="400">
              <VTextField label="Field 1" />
              <VTextField
                data-testid="field-2"
                label="Field 2"
                onKeydown={ (e: KeyboardEvent) => {
                  if (e.key === 'Enter') model.value = false
                }}
              />
            </VSheet>
          ),
        }}
      </VMenu>
    ))

    await userEvent.click(screen.getByTestId('btn'))
    await expect.poll(() => model.value).toBe(true)

    const input = screen.getByCSS('[data-testid="field-2"] input')
    await expect.poll(() => {
      input.focus()
      return document.activeElement
    }).toBe(input)

    await userEvent.keyboard('{Enter}')
    await wait(300)
    expect(model.value).toBe(false)

    await wait(200)
    expect(model.value).toBe(false)
  })

  it('should toggle at the cursor on contextmenu and close on left click', async () => {
    render(() => (
      <VSheet data-testid="area" height="300" width="300">
        <VMenu activator="parent" contextMenu>
          <VSheet data-testid="menu-content" height="40" width="80" />
        </VMenu>
      </VSheet>
    ))

    const area = screen.getByTestId('area')
    await userEvent.click(area)
    await wait(100)
    expect(screen.queryByTestId('menu-content')).toBeNull()

    const box = area.getBoundingClientRect()
    const event = new MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: box.left + 100, clientY: box.top + 120 })
    area.dispatchEvent(event)
    expect(event.defaultPrevented).toBe(true)

    await expect.poll(() => screen.queryByTestId('menu-content')).toBeVisible()
    const content = screen.getByTestId('menu-content').getBoundingClientRect()
    expect(Math.round(content.left)).toBe(Math.round(box.left + 100))
    expect(Math.round(content.top)).toBe(Math.round(box.top + 120))

    area.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: box.left + 10, clientY: box.top + 10 }))
    await expect.poll(() => screen.queryByTestId('menu-content')).toBeNull()

    area.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: box.left + 10, clientY: box.top + 10 }))
    await expect.poll(() => screen.queryByTestId('menu-content')).toBeVisible()
    await userEvent.click(area, { position: { x: 200, y: 250 } })
    await expect.poll(() => screen.queryByTestId('menu-content')).toBeNull()
  })

  it('should open a context menu on long-press at the touch point', async () => {
    render(() => (
      <VSheet data-testid="area" height="300" width="300">
        <VMenu activator="parent" contextMenu>
          <VSheet data-testid="menu-content" height="40" width="80" />
        </VMenu>
      </VSheet>
    ))
    await nextTick()

    const area = screen.getByTestId('area')
    const { left: x, top: y } = area.getBoundingClientRect()

    touch(area).start(x + 60, y + 70)
    await wait(200)
    touch(area).end(x + 60, y + 70)
    await wait(400)
    expect(screen.queryByTestId('menu-content')).toBeNull()

    touch(area).start(x + 60, y + 70)
    await expect.poll(() => screen.queryByTestId('menu-content')).toBeVisible()
    touch(area).end(x + 60, y + 70)

    const content = screen.getByTestId('menu-content').getBoundingClientRect()
    expect(Math.round(content.left)).toBe(Math.round(x + 60))
    expect(Math.round(content.top)).toBe(Math.round(y + 70))
  })

  it('should open only the innermost context menu on long-press', async () => {
    render(() => (
      <VSheet data-testid="outer" height="300" width="300">
        <VMenu activator="parent" contextMenu>
          <VSheet data-testid="outer-content" height="40" width="80" />
        </VMenu>
        <VSheet data-testid="inner" height="100" width="100">
          <VMenu activator="parent" contextMenu>
            <VSheet data-testid="inner-content" height="40" width="80" />
          </VMenu>
        </VSheet>
      </VSheet>
    ))
    await nextTick()

    const inner = screen.getByTestId('inner')
    const { left: x, top: y } = inner.getBoundingClientRect()

    touch(inner).start(x + 10, y + 10)
    await expect.poll(() => screen.queryByTestId('inner-content')).toBeVisible()
    touch(inner).end(x + 10, y + 10)
    await wait(300)

    expect(screen.queryByTestId('inner-content')).toBeVisible()
    expect(screen.queryByTestId('outer-content')).toBeNull()
  })

  it('should close other menus when long-pressing another activator', async () => {
    render(() => (
      <div class="d-flex">
        <VSheet data-testid="a" height="100" width="100">
          <VMenu activator="parent" contextMenu>
            <VSheet data-testid="a-content" height="40" width="80" />
          </VMenu>
        </VSheet>
        <VSheet data-testid="b" height="100" width="100">
          <VMenu activator="parent" contextMenu>
            <VSheet data-testid="b-content" height="40" width="80" />
          </VMenu>
        </VSheet>
      </div>
    ))
    await nextTick()

    const a = screen.getByTestId('a')
    const b = screen.getByTestId('b')

    touch(a).start(a.getBoundingClientRect().left + 10, a.getBoundingClientRect().top + 10)
    await expect.poll(() => screen.queryByTestId('a-content')).toBeVisible()

    touch(b).start(b.getBoundingClientRect().left + 10, b.getBoundingClientRect().top + 10)
    await expect.poll(() => screen.queryByTestId('b-content')).toBeVisible()
    await expect.poll(() => screen.queryByTestId('a-content')).toBeNull()
  })

  it('should open once when the browser fires contextmenu during the long-press', async () => {
    render(() => (
      <VSheet data-testid="area" height="100" width="100">
        <VMenu activator="parent" contextMenu>
          <VSheet data-testid="menu-content" height="40" width="80" />
        </VMenu>
      </VSheet>
    ))
    await nextTick()

    const area = screen.getByTestId('area')
    const { left: x, top: y } = area.getBoundingClientRect()

    touch(area).start(x + 10, y + 10)
    await wait(200)
    // a real event: the browser flushes microtasks between listeners, which script-dispatched events skip
    await userEvent.click(area, { button: 'right', position: { x: 10, y: 10 } })
    await expect.poll(() => screen.queryByTestId('menu-content')).toBeVisible()
    await wait(600)

    expect(screen.queryByTestId('menu-content')).toBeVisible()
  })

  it('should keep a cursor-positioned menu attached to the activator on scroll', async () => {
    render(() => (
      <div data-testid="scroller" style="height: 200px; overflow: auto">
        <VSheet data-testid="area" height="600" width="300">
          <VMenu activator="parent" contextMenu>
            <VSheet data-testid="menu-content" height="40" width="80" />
          </VMenu>
        </VSheet>
      </div>
    ))
    await nextTick()

    const area = screen.getByTestId('area')
    const box = area.getBoundingClientRect()
    const top = Math.round(box.top + 100)
    area.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: box.left + 50, clientY: box.top + 100 }))

    const contentTop = () => Math.round(screen.getByTestId('menu-content').getBoundingClientRect().top)
    await expect.poll(contentTop).toBe(top)

    screen.getByTestId('scroller').scrollTop = 40
    await expect.poll(contentTop).toBe(top - 40)
  })

  it('should move focus into a context menu and navigate it with arrows', async () => {
    render(() => (
      <VList>
        <VListItem data-testid="row" link title="Row">
          <VMenu activator="parent">
            <VList>
              <VListItem data-testid="click-item" link title="Click" />
            </VList>
          </VMenu>
          <VMenu activator="parent" contextMenu>
            <VList>
              <VListItem data-testid="context-item" link title="Context" />
            </VList>
          </VMenu>
        </VListItem>
      </VList>
    ))

    await userEvent.click(screen.getByTestId('row'), { button: 'right' })
    await expect.poll(() => screen.queryByTestId('context-item')).toBeVisible()
    await expect.poll(() => screen.getByTestId('context-item').closest('.v-overlay__content')).toHaveFocus()

    await userEvent.keyboard('{ArrowDown}')
    await expect.poll(() => screen.getByTestId('context-item')).toHaveFocus()
    expect(screen.queryByTestId('click-item')).toBeNull()

    await userEvent.keyboard('{Escape}')
    await expect.poll(() => screen.getByTestId('row')).toHaveFocus()
    await userEvent.keyboard('{ArrowDown}')
    await expect.poll(() => screen.queryByTestId('click-item')).toBeVisible()
    await expect.poll(() => screen.queryByTestId('context-item')).toBeNull()
  })

  it('should close on right and middle click outside', async () => {
    render(() => (
      <div class="d-flex ga-4">
        <VMenu contextMenu>
          {{
            activator: ({ props }) => <VSheet data-testid="area" height="200" width="200" { ...props } />,
            default: () => <VSheet data-testid="menu-content" height="40" width="80" />,
          }}
        </VMenu>
        <VSheet data-testid="outside" height="200" width="200" />
      </div>
    ))

    const area = screen.getByTestId('area')
    const outside = screen.getByTestId('outside')

    await userEvent.click(area, { button: 'right' })
    await expect.poll(() => screen.queryByTestId('menu-content')).toBeVisible()

    await userEvent.click(outside, { button: 'right' })
    await expect.poll(() => screen.queryByTestId('menu-content')).toBeNull()

    await userEvent.click(area, { button: 'right' })
    await expect.poll(() => screen.queryByTestId('menu-content')).toBeVisible()
    await userEvent.click(outside, { button: 'middle' })
    await expect.poll(() => screen.queryByTestId('menu-content')).toBeNull()
  })

  describe('enter transition', () => {
    beforeEach(() => commands.setReduceMotionDisabled())

    afterEach(() => commands.setReduceMotionEnabled())

    it('should stay open when hovering the content', async () => {
      let entered = false
      render(() => (
        <VMenu openOnHover openDelay={ 100 } closeDelay={ 50 } onAfterEnter={ () => entered = true }>
          {{
            activator: ({ props }: any) => <VBtn data-testid="activator" { ...props }>Menu</VBtn>,
            default: () => (
              <VList>
                <VListItem data-testid="item" title="Item" />
              </VList>
            ),
          }}
        </VMenu>
      ))

      await userEvent.hover(screen.getByTestId('activator'))
      await expect.poll(() => screen.queryByTestId('item')).toBeTruthy()
      await userEvent.hover(screen.getByTestId('item'), { force: true })
      await expect.poll(() => entered).toBe(true)
      await wait(100)

      expect(screen.getByTestId('item')).toBeVisible()
    })

    it('should not let a double-click on the activator reach the content', async () => {
      const clicked: string[] = []
      render(() => (
        <VMenu location="center">
          {{
            activator: ({ props }: any) => <VBtn data-testid="activator" { ...props }>Menu</VBtn>,
            default: () => (
              <VList>
                {['1', '2', '3'].map(value => <VListItem title={ value } onClick={ () => clicked.push(value) } />)}
              </VList>
            ),
          }}
        </VMenu>
      ))

      const activator = screen.getByTestId('activator')
      await userEvent.click(activator)
      await wait(50)
      await userEvent.click(activator, { force: true })
      await expect.poll(() => document.querySelector('.v-overlay--active')).toBeNull()

      expect(clicked).toEqual([])
    })

    it('should accept pointer events after reopening during the leave transition', async () => {
      const model = ref(false)
      let entered = 0
      render(() => (
        <>
          <VBtn id="activator">Menu</VBtn>
          <VMenu v-model={ model.value } activator="#activator" onAfterEnter={ () => entered++ }>
            <VList>
              <VListItem data-testid="item" title="Item" />
            </VList>
          </VMenu>
        </>
      ))

      model.value = true
      await expect.poll(() => entered).toBe(1)
      model.value = false
      await wait(30)
      model.value = true
      await expect.poll(() => entered).toBe(2)

      expect(getComputedStyle(screen.getByTestId('item')).pointerEvents).toBe('auto')
    })
  })

  describe('window inside a menu above the activator', () => {
    beforeEach(() => commands.setReduceMotionDisabled())

    afterEach(() => commands.setReduceMotionEnabled())

    it('should keep views pinned to the bottom edge while the height animates', async () => {
      const view = ref('short')
      render(() => (
        <div style="padding-top: 400px">
          <VMenu location="top" transition={ false }>
            {{
              activator: ({ props }: any) => <button { ...props } data-testid="activator">Open</button>,
              default: () => (
                <VWindow v-model={ view.value } data-testid="window">
                  <VWindowItem value="short"><div data-testid="short" style="height: 50px" /></VWindowItem>
                  <VWindowItem value="tall"><div data-testid="tall" style="height: 200px" /></VWindowItem>
                </VWindow>
              ),
            }}
          </VMenu>
        </div>
      ))

      await userEvent.click(screen.getByTestId('activator'))
      await commands.waitStable('.v-overlay__content')

      view.value = 'tall'
      await wait(100)

      const bottom = screen.getByTestId('window').getBoundingClientRect().bottom
      expect(screen.getByTestId('short').getBoundingClientRect().bottom).toBeCloseTo(bottom, 0)
      expect(screen.getByTestId('tall').getBoundingClientRect().bottom).toBeCloseTo(bottom, 0)
    })
  })

  describe('cascade close', () => {
    beforeEach(() => commands.setReduceMotionDisabled())

    afterEach(() => commands.setReduceMotionEnabled())

    it('should keep submenus open on mouse-leave when the root menu was not hover-opened', async () => {
      render(() => (
        <div>
          <VBtn data-testid="top-btn">
            Open
            <VMenu activator="parent">
              <VList>
                <VListItem data-testid="l1-item" link>
                  <span>L1</span>
                  <VMenu openOnFocus={ false } activator="parent" openOnHover submenu>
                    <VList>
                      <VListItem data-testid="l2-item" link>L2</VListItem>
                    </VList>
                  </VMenu>
                </VListItem>
              </VList>
            </VMenu>
          </VBtn>
          <div data-testid="outside" style="height: 40px;">outside</div>
        </div>
      ))

      // root opened by click → the whole chain is sticky against hover-leave
      await userEvent.click(screen.getByTestId('top-btn'))
      await expect.poll(() => screen.queryByTestId('l1-item')).toBeVisible()

      // hover-opened submenu, then leave entirely → stays open
      await userEvent.hover(screen.getByTestId('l1-item'))
      await expect.poll(() => screen.queryByTestId('l2-item')).toBeVisible()
      await userEvent.hover(screen.getByTestId('outside'))
      await wait(600)
      expect(screen.queryByTestId('l2-item')).toBeVisible()

      // keyboard-opened submenu, then leave → also stays open
      screen.getByTestId('l1-item').focus()
      await userEvent.keyboard('{ArrowRight}')
      await expect.poll(() => screen.queryByTestId('l2-item')).toBeVisible()
      await userEvent.hover(screen.getByTestId('outside'))
      await wait(600)

      expect(screen.queryByTestId('l2-item')).toBeVisible()
    })

    it('should collapse the whole chain when the cursor leaves a hover-opened root menu', async () => {
      render(() => (
        <div>
          <VBtn data-testid="top-btn" openOnHover>
            Open
            <VMenu activator="parent" openOnHover>
              <VList>
                <VListItem data-testid="l1-item" link>
                  <span>L1</span>
                  <VMenu openOnFocus={ false } activator="parent" openOnHover submenu>
                    <VList>
                      <VListItem data-testid="l2-item" link>
                        <span>L2</span>
                        <VMenu openOnFocus={ false } activator="parent" openOnHover submenu>
                          <VList>
                            <VListItem data-testid="l3-item" link>L3</VListItem>
                          </VList>
                        </VMenu>
                      </VListItem>
                    </VList>
                  </VMenu>
                </VListItem>
              </VList>
            </VMenu>
          </VBtn>
          <div data-testid="outside" style="height: 200px;">outside</div>
        </div>
      ))

      // hover the whole chain open
      await userEvent.hover(screen.getByTestId('top-btn'))
      await expect.poll(() => screen.queryByTestId('l1-item')).toBeVisible()
      await userEvent.hover(screen.getByTestId('l1-item'))
      await expect.poll(() => screen.queryByTestId('l2-item')).toBeVisible()
      await userEvent.hover(screen.getByTestId('l2-item'))
      await expect.poll(() => screen.queryByTestId('l3-item')).toBeVisible()

      // cursor leaves everything → the entire tree collapses (root was hover-opened)
      await userEvent.hover(screen.getByTestId('outside'))

      await expect.poll(() => screen.queryByTestId('l3-item'), { timeout: 2500 }).toBeNull()
      await expect.poll(() => screen.queryByTestId('l2-item'), { timeout: 2500 }).toBeNull()
      await expect.poll(() => screen.queryByTestId('l1-item'), { timeout: 2500 }).toBeNull()
    })

    it('should return focus to the top-level activator after clicking the deepest item', async () => {
      render(() => (
        <div>
          <button data-testid="before">before</button>
          <VBtn data-testid="top-btn">
            Open
            <VMenu activator="parent">
              <VList>
                <VListItem data-testid="l1-item" link>
                  <span>L1</span>
                  <VMenu openOnFocus={ false } activator="parent" openOnHover submenu>
                    <VList>
                      <VListItem data-testid="l2-item" link>
                        <span>L2</span>
                        <VMenu openOnFocus={ false } activator="parent" openOnHover submenu>
                          <VList>
                            <VListItem data-testid="l3-item" link>L3</VListItem>
                          </VList>
                        </VMenu>
                      </VListItem>
                    </VList>
                  </VMenu>
                </VListItem>
              </VList>
            </VMenu>
          </VBtn>
        </div>
      ))

      const topBtn = screen.getByTestId('top-btn')
      await userEvent.click(topBtn)
      await expect.poll(() => screen.queryByTestId('l1-item')).toBeVisible()

      await userEvent.hover(screen.getByTestId('l1-item'))
      await expect.poll(() => screen.queryByTestId('l2-item')).toBeVisible()

      await userEvent.hover(screen.getByTestId('l2-item'))
      await expect.poll(() => screen.queryByTestId('l3-item')).toBeVisible()

      await userEvent.click(screen.getByTestId('l3-item'))
      await wait(300)
      await expect.poll(() => screen.queryByTestId('l1-item')).toBeNull()

      expect(document.activeElement).toBe(topBtn)
    })

    // The hover-leave verdict only follows the menu chain for actual submenus. A tooltip
    // (or any non-submenu overlay) nested in a click-opened menu must still close on its own.
    it('should close a tooltip nested in a click-opened menu when the mouse leaves', async () => {
      render(() => (
        <div>
          <VBtn data-testid="top-btn">
            Open
            <VMenu activator="parent">
              <VList>
                <VListItem data-testid="item" link>
                  <span>Item</span>
                  <VTooltip activator="parent" openOnHover>
                    <span data-testid="tip">tip</span>
                  </VTooltip>
                </VListItem>
              </VList>
            </VMenu>
          </VBtn>
          <div data-testid="outside" style="height: 40px;">outside</div>
        </div>
      ))

      await userEvent.click(screen.getByTestId('top-btn'))
      await expect.poll(() => screen.queryByTestId('item')).toBeVisible()

      await userEvent.hover(screen.getByTestId('item'))
      await expect.poll(() => screen.queryByTestId('tip')).toBeVisible()

      // VTooltip is eager, so its content stays mounted — assert it hides, not unmounts
      await userEvent.hover(screen.getByTestId('outside'))
      await expect.poll(() => screen.queryByTestId('tip')).not.toBeVisible()
    })

    it('should keep the parent menu open when parts of inner content hide on click', async () => {
      const showMore = ref(false)
      render(() => (
        <VBtn data-testid="menu-activator">
          Open
          <VMenu activator="parent" closeOnContentClick={ false }>
            <VSheet class="pa-3" data-testid="menu-content">
              <VBtn data-testid="submenu-activator" onClick={ () => (showMore.value = true) }>
                Show more
                <VMenu activator="parent" closeOnContentClick={ false } location="end top">
                  <VSheet class="pa-3">Submenu content</VSheet>
                </VMenu>
              </VBtn>
              { showMore.value && (
                <div
                  data-testid="collapsible-content"
                  style="height: 200px;"
                  onClick={ () => (showMore.value = false) }
                >More content</div>
              )}
            </VSheet>
          </VMenu>
        </VBtn>
      ))

      await userEvent.click(screen.getByTestId('menu-activator'))
      await expect.poll(() => screen.queryByTestId('menu-content')).toBeVisible()

      await userEvent.click(screen.getByTestId('submenu-activator'))
      await expect.poll(() => screen.queryByText('Submenu content')).toBeVisible()

      await userEvent.click(screen.getByTestId('collapsible-content'))
      await wait(300)

      expect(screen.queryByTestId('menu-content')).toBeVisible()
    })

    it('should close the whole stack when clicking outside with submenus open', async () => {
      render(() => (
        <div>
          <VBtn data-testid="opener">
            Open
            <VMenu activator="parent">
              <VList>
                <VListItem data-testid="l1" link>
                  <VListItemTitle>L1</VListItemTitle>
                  <VMenu activator="parent" openOnHover submenu>
                    <VList>
                      <VListItem data-testid="l2" link>
                        <VListItemTitle>L2</VListItemTitle>
                        <VMenu activator="parent" openOnHover submenu>
                          <VList>
                            <VListItem data-testid="l3" link>L3</VListItem>
                          </VList>
                        </VMenu>
                      </VListItem>
                    </VList>
                  </VMenu>
                </VListItem>
              </VList>
            </VMenu>
          </VBtn>
          <div data-testid="outside" style="position: fixed; bottom: 0; right: 0; width: 120px; height: 120px;">out</div>
        </div>
      ))

      await userEvent.click(screen.getByTestId('opener'))
      await expect.poll(() => screen.queryByTestId('l1')).toBeVisible()
      await userEvent.hover(screen.getByTestId('l1'))
      await expect.poll(() => screen.queryByTestId('l2')).toBeVisible()
      await userEvent.hover(screen.getByTestId('l2'))
      await expect.poll(() => screen.queryByTestId('l3')).toBeVisible()

      await userEvent.click(screen.getByTestId('outside'))
      await expect.poll(() => screen.queryByTestId('l1')).toBeNull()
    })

    it('should return focus to the activator after clicking an interactive tooltip inside the content', async () => {
      render(() => (
        <div>
          <VBtn data-testid="opener">
            Open
            <VMenu activator="parent" closeOnContentClick={ false }>
              <VSheet class="pa-4" data-testid="menu-content">
                <VTextField data-testid="field" />
                <VBtn data-testid="tip-activator">
                  Hover me
                  <VTooltip activator="parent" interactive openOnHover>
                    <span data-testid="tip-content">Tooltip</span>
                  </VTooltip>
                </VBtn>
              </VSheet>
            </VMenu>
          </VBtn>
          <div data-testid="away" style="position: fixed; bottom: 0; right: 0; width: 120px; height: 120px;">away</div>
        </div>
      ))

      await userEvent.click(screen.getByTestId('opener'))
      await expect.poll(() => screen.queryByTestId('menu-content')).toBeVisible()

      await userEvent.click(screen.getByCSS('[data-testid="field"] input'))

      await userEvent.hover(screen.getByTestId('tip-activator'))
      await expect.poll(() => screen.queryByTestId('tip-content')).toBeVisible()
      await userEvent.click(screen.getByTestId('tip-content'))

      await userEvent.keyboard('{Escape}')
      await expect.poll(() => screen.queryByTestId('tip-content')).not.toBeVisible()
      expect(screen.getByTestId('menu-content')).toBeVisible()

      await userEvent.keyboard('{Escape}')
      await expect.poll(() => screen.queryByTestId('menu-content')).toBeNull()
      await expect.poll(() => screen.getByTestId('opener')).toHaveFocus()
    })

    it('should close the parent menu when clicking outside an autocomplete child', async () => {
      render(() => (
        <div>
          <VBtn data-testid="opener">
            Open
            <VMenu activator="parent" closeOnContentClick={ false }>
              <VSheet class="pa-4" data-testid="menu-content">
                <VAutocomplete items={['California', 'Colorado', 'Florida', 'Texas']} label="Autocomplete" />
              </VSheet>
            </VMenu>
          </VBtn>
          <div data-testid="outside" style="position: fixed; bottom: 0; right: 0; width: 120px; height: 120px;">out</div>
        </div>
      ))

      await userEvent.click(screen.getByTestId('opener'))
      await expect.poll(() => screen.queryByTestId('menu-content')).toBeVisible()
      await userEvent.click(screen.getByCSS('input[role="combobox"]'))
      await expect.poll(() => screen.queryByText('California')).toBeVisible()

      await userEvent.click(screen.getByTestId('outside'))
      await expect.poll(() => screen.queryByTestId('menu-content')).toBeNull()
    })

    it('should close when clicking outside with a contained overlay open inside', async () => {
      const overlay = ref(true)
      render(() => (
        <div>
          <VBtn data-testid="opener">
            Open
            <VMenu activator="parent" closeOnContentClick={ false }>
              <VCard title="Menu" width="200" height="200" data-testid="menu-content">
                <VOverlay v-model={ overlay.value } contained>
                  <div data-testid="overlay-content">Overlay</div>
                </VOverlay>
              </VCard>
            </VMenu>
          </VBtn>
          <div data-testid="outside" style="position: fixed; bottom: 0; right: 0; width: 120px; height: 120px;">out</div>
        </div>
      ))

      await userEvent.click(screen.getByTestId('opener'))
      await expect.poll(() => screen.queryByTestId('overlay-content')).toBeVisible()

      await userEvent.click(screen.getByTestId('outside'))
      await expect.poll(() => screen.queryByTestId('menu-content')).toBeNull()
    })

    it('should close only the contained overlay when clicking its scrim', async () => {
      const overlay = ref(true)
      render(() => (
        <VBtn data-testid="opener">
          Open
          <VMenu activator="parent" closeOnContentClick={ false }>
            <VCard title="Menu" width="200" height="200" data-testid="menu-content">
              <VOverlay v-model={ overlay.value } contained>
                <div data-testid="overlay-content">Overlay</div>
              </VOverlay>
            </VCard>
          </VMenu>
        </VBtn>
      ))

      await userEvent.click(screen.getByTestId('opener'))
      await expect.poll(() => screen.queryByTestId('overlay-content')).toBeVisible()

      await userEvent.click(screen.getByCSS('.v-overlay--contained .v-overlay__scrim'))
      await expect.poll(() => overlay.value).toBe(false)
      expect(screen.getByTestId('menu-content')).toBeVisible()
    })

    it('should keep the top menu open when clicking a sibling after opening a deep submenu', async () => {
      render(() => (
        <VBtn data-testid="opener">
          Open
          <VMenu activator="parent">
            <VList>
              <VListItem data-testid="l1-1" link>
                <VListItemTitle>L1.1</VListItemTitle>
                <VMenu activator="parent" submenu>
                  <VList>
                    <VListItem data-testid="l2-1" link>
                      <VListItemTitle>L2.1</VListItemTitle>
                      <VMenu activator="parent" submenu>
                        <VList>
                          <VListItem data-testid="l3-1" link>L3.1</VListItem>
                        </VList>
                      </VMenu>
                    </VListItem>
                  </VList>
                </VMenu>
              </VListItem>
              <VListItem data-testid="l1-2" link>
                <VListItemTitle>L1.2</VListItemTitle>
                <VMenu activator="parent" submenu>
                  <VList>
                    <VListItem data-testid="l2-2" link>L2.2</VListItem>
                  </VList>
                </VMenu>
              </VListItem>
            </VList>
          </VMenu>
        </VBtn>
      ))

      await userEvent.click(screen.getByTestId('opener'))
      await expect.poll(() => screen.queryByTestId('l1-1')).toBeVisible()
      await userEvent.click(screen.getByTestId('l1-1'))
      await expect.poll(() => screen.queryByTestId('l2-1')).toBeVisible()
      await userEvent.click(screen.getByTestId('l2-1'))
      await expect.poll(() => screen.queryByTestId('l3-1')).toBeVisible()

      await userEvent.click(screen.getByTestId('l1-2'))
      await wait(300)

      // Top menu stays open, the previously open branch collapses.
      expect(screen.queryByTestId('l1-1')).toBeVisible()
      expect(screen.queryByTestId('l3-1')).toBeNull()
    })

    // A non-menu overlay child (tooltip, plain overlay) doesn't participate in the
    // menu close cascade, so an outside click used to leave the menu open.
    it('should close the menu on outside click while a tooltip child is open', async () => {
      render(() => (
        <div>
          <VBtn data-testid="opener">
            Open
            <VMenu activator="parent" closeOnContentClick={ false }>
              <VSheet class="pa-4" data-testid="menu-content">
                <VBtn data-testid="tip-btn">
                  Tip
                  <VTooltip activator="parent" openOnHover={ false } openOnClick>Tooltip</VTooltip>
                </VBtn>
                <VBtn data-testid="other">Other</VBtn>
              </VSheet>
            </VMenu>
          </VBtn>
          <div data-testid="outside" style="position: fixed; bottom: 0; right: 0; width: 120px; height: 120px;">out</div>
        </div>
      ))

      await userEvent.click(screen.getByTestId('opener'))
      await expect.poll(() => screen.queryByTestId('menu-content')).toBeVisible()
      await userEvent.click(screen.getByTestId('tip-btn'))
      await expect.poll(() => screen.queryByText('Tooltip')).toBeVisible()

      await userEvent.click(screen.getByTestId('outside'))
      await expect.poll(() => screen.queryByTestId('menu-content')).toBeNull()
    })

    it('should keep the menu open when clicking inside it while a tooltip child is open', async () => {
      render(() => (
        <VBtn data-testid="opener">
          Open
          <VMenu activator="parent" closeOnContentClick={ false }>
            <VSheet class="pa-4" data-testid="menu-content">
              <VBtn data-testid="tip-btn">
                Tip
                <VTooltip activator="parent" openOnHover={ false } openOnClick>Tooltip</VTooltip>
              </VBtn>
              <VBtn data-testid="other">Other</VBtn>
            </VSheet>
          </VMenu>
        </VBtn>
      ))

      await userEvent.click(screen.getByTestId('opener'))
      await expect.poll(() => screen.queryByTestId('menu-content')).toBeVisible()
      await userEvent.click(screen.getByTestId('tip-btn'))
      await expect.poll(() => screen.queryByText('Tooltip')).toBeVisible()

      await userEvent.click(screen.getByTestId('other'))
      await wait(300)
      expect(screen.queryByTestId('menu-content')).toBeVisible()
    })

    it('should keep the menu open when dismissing a scrimmed child overlay', async () => {
      render(() => (
        <VBtn data-testid="opener">
          Open
          <VMenu activator="parent" closeOnContentClick={ false }>
            <VSheet class="pa-4" data-testid="menu-content">
              <VBtn data-testid="dialog-btn">
                Dialog
                <VDialog activator="parent" width="200">
                  <VSheet class="pa-4" data-testid="dialog-content">Dialog</VSheet>
                </VDialog>
              </VBtn>
            </VSheet>
          </VMenu>
        </VBtn>
      ))

      await userEvent.click(screen.getByTestId('opener'))
      await expect.poll(() => screen.queryByTestId('menu-content')).toBeVisible()
      await userEvent.click(screen.getByTestId('dialog-btn'))
      await expect.poll(() => screen.queryByTestId('dialog-content')).toBeVisible()

      await userEvent.click(document.querySelector('.v-overlay__scrim')!, { position: { x: 5, y: 5 } })
      await expect.poll(() => screen.queryByTestId('dialog-content')).toBeNull()
      await wait(300)
      expect(screen.queryByTestId('menu-content')).toBeVisible()
    })

    it('should not close a hosting menu when clicking an item of a menu inside a dialog', async () => {
      render(() => (
        <VBtn data-testid="opener">
          Open
          <VMenu activator="parent" closeOnContentClick={ false }>
            <VSheet class="pa-4" data-testid="menu-content">
              <VBtn data-testid="dialog-btn">
                Dialog
                <VDialog activator="parent" width="300">
                  <VSheet class="pa-4" data-testid="dialog-content">
                    <VBtn data-testid="inner-opener">
                      Inner menu
                      <VMenu activator="parent">
                        <VBtn data-testid="inner-item">
                          Item
                          <VMenu activator="parent" submenu>
                            <VBtn data-testid="deep-item">Deep</VBtn>
                          </VMenu>
                        </VBtn>
                      </VMenu>
                    </VBtn>
                  </VSheet>
                </VDialog>
              </VBtn>
            </VSheet>
          </VMenu>
        </VBtn>
      ))

      await userEvent.click(screen.getByTestId('opener'))
      await expect.poll(() => screen.queryByTestId('menu-content')).toBeVisible()
      await userEvent.click(screen.getByTestId('dialog-btn'))
      await expect.poll(() => screen.queryByTestId('dialog-content')).toBeVisible()

      await userEvent.click(screen.getByTestId('inner-opener'))
      await expect.poll(() => screen.queryByTestId('inner-item')).toBeVisible()
      await userEvent.click(screen.getByTestId('inner-item'))
      await expect.poll(() => screen.queryByTestId('deep-item')).toBeVisible()

      // The cascade closes both menus inside the dialog, and stops there.
      await userEvent.click(screen.getByTestId('deep-item'))
      await expect.poll(() => screen.queryByTestId('inner-item')).toBeNull()

      expect(screen.queryByTestId('deep-item')).toBeNull()
      expect(screen.queryByTestId('dialog-content')).toBeVisible()
      expect(screen.queryByTestId('menu-content')).toBeVisible()
    })
  })

  describe('one submenu open per level', () => {
    beforeEach(() => commands.setReduceMotionDisabled())

    afterEach(() => commands.setReduceMotionEnabled())

    function renderSiblings () {
      return render(() => (
        <div>
          <VBtn data-testid="top-btn">
            Open
            <VMenu activator="parent">
              <VList>
                <VListItem data-testid="a-item" link>
                  <span>A</span>
                  <VMenu openOnFocus={ false } activator="parent" openOnHover submenu>
                    <VList>
                      <VListItem data-testid="a-sub" link>A-1</VListItem>
                    </VList>
                  </VMenu>
                </VListItem>
                <VListItem data-testid="b-item" link>
                  <span>B</span>
                  <VMenu openOnFocus={ false } activator="parent" openOnHover submenu>
                    <VList>
                      <VListItem data-testid="b-sub" link>B-1</VListItem>
                    </VList>
                  </VMenu>
                </VListItem>
              </VList>
            </VMenu>
          </VBtn>
        </div>
      ))
    }

    it('should close a hover-opened submenu when a sibling submenu opens on hover', async () => {
      renderSiblings()

      await userEvent.click(screen.getByTestId('top-btn'))
      await expect.poll(() => screen.queryByTestId('a-item')).toBeVisible()

      await userEvent.hover(screen.getByTestId('a-item'))
      await expect.poll(() => screen.queryByTestId('a-sub')).toBeVisible()

      await userEvent.hover(screen.getByTestId('b-item'))
      await expect.poll(() => screen.queryByTestId('b-sub')).toBeVisible()

      // only one submenu should remain open at this level
      await expect.poll(() => screen.queryByTestId('a-sub')).toBeNull()
    })

    it('should close a keyboard-opened submenu when a sibling submenu opens on hover', async () => {
      renderSiblings()

      await userEvent.click(screen.getByTestId('top-btn'))
      await expect.poll(() => screen.queryByTestId('a-item')).toBeVisible()

      screen.getByTestId('a-item').focus()
      await userEvent.keyboard('{ArrowRight}')
      await expect.poll(() => screen.queryByTestId('a-sub')).toBeVisible()

      await userEvent.hover(screen.getByTestId('b-item'))
      await expect.poll(() => screen.queryByTestId('b-sub')).toBeVisible()

      await expect.poll(() => screen.queryByTestId('a-sub')).toBeNull()
    })

    it('should close a submenu and its open descendants when a sibling opens', async () => {
      render(() => (
        <div>
          <VBtn data-testid="top-btn">
            Open
            <VMenu activator="parent">
              <VList>
                <VListItem data-testid="a-item" link>
                  <span>A</span>
                  <VMenu openOnFocus={ false } activator="parent" openOnHover submenu>
                    <VList>
                      <VListItem data-testid="a-sub" link>
                        <span>A-1</span>
                        <VMenu openOnFocus={ false } activator="parent" openOnHover submenu>
                          <VList>
                            <VListItem data-testid="a-sub-sub" link>A-1-a</VListItem>
                          </VList>
                        </VMenu>
                      </VListItem>
                    </VList>
                  </VMenu>
                </VListItem>
                <VListItem data-testid="b-item" link>
                  <span>B</span>
                  <VMenu openOnFocus={ false } activator="parent" openOnHover submenu>
                    <VList>
                      <VListItem data-testid="b-sub" link>B-1</VListItem>
                    </VList>
                  </VMenu>
                </VListItem>
              </VList>
            </VMenu>
          </VBtn>
        </div>
      ))

      await userEvent.click(screen.getByTestId('top-btn'))
      await expect.poll(() => screen.queryByTestId('a-item')).toBeVisible()

      await userEvent.hover(screen.getByTestId('a-item'))
      await expect.poll(() => screen.queryByTestId('a-sub')).toBeVisible()
      await userEvent.hover(screen.getByTestId('a-sub'))
      await expect.poll(() => screen.queryByTestId('a-sub-sub')).toBeVisible()

      // switching to sibling B should collapse A and its whole open subtree
      await userEvent.hover(screen.getByTestId('b-item'))
      await expect.poll(() => screen.queryByTestId('b-sub')).toBeVisible()

      await expect.poll(() => screen.queryByTestId('a-sub')).toBeNull()
      expect(screen.queryByTestId('a-sub-sub')).toBeNull()
    })
  })

  describe('submenu keyboard navigation', () => {
    it('should close submenus one level at a time with ArrowLeft and keep focus inside', async () => {
      render(() => (
        <div>
          <button data-testid="before">before</button>
          <VBtn data-testid="top-btn">
            Open
            <VMenu activator="parent">
              <VList>
                <VListItem data-testid="l1-item-1" link>L1-1</VListItem>
                <VListItem data-testid="l1-item-2" link>
                  <span>L1-2</span>
                  <VMenu openOnFocus={ false } activator="parent" openOnHover submenu>
                    <VList>
                      <VListItem data-testid="l2-item-1" link>L2-1</VListItem>
                      <VListItem data-testid="l2-item-2" link>
                        <span>L2-2</span>
                        <VMenu openOnFocus={ false } activator="parent" openOnHover submenu>
                          <VList>
                            <VListItem data-testid="l3-item-1" link>L3-1</VListItem>
                            <VListItem data-testid="l3-item-2" link>L3-2</VListItem>
                          </VList>
                        </VMenu>
                      </VListItem>
                    </VList>
                  </VMenu>
                </VListItem>
              </VList>
            </VMenu>
          </VBtn>
          <button data-testid="after">after</button>
        </div>
      ))

      screen.getByTestId('before').focus()

      await userEvent.keyboard('{Tab}')
      await expect.poll(() => document.activeElement).toBe(screen.getByTestId('top-btn'))

      await userEvent.keyboard('{ArrowDown}')
      await expect.poll(() => document.activeElement).toBe(screen.getByTestId('l1-item-1'))
      await userEvent.keyboard('{ArrowDown}')
      await expect.poll(() => document.activeElement).toBe(screen.getByTestId('l1-item-2'))

      await userEvent.keyboard('{ArrowRight}')
      await expect.poll(() => document.activeElement).toBe(screen.getByTestId('l2-item-1'))
      await userEvent.keyboard('{ArrowDown}')
      await expect.poll(() => document.activeElement).toBe(screen.getByTestId('l2-item-2'))

      await userEvent.keyboard('{ArrowRight}')
      await expect.poll(() => document.activeElement).toBe(screen.getByTestId('l3-item-1'))

      await userEvent.keyboard('{Control>}{ArrowLeft}{/Control}')
      expect(screen.getByTestId('l3-item-1')).toHaveFocus()

      await userEvent.keyboard('{ArrowLeft}')
      await expect.poll(() => screen.queryByTestId('l3-item-1')).toBeNull()
      expect(screen.queryByTestId('l2-item-1')).toBeVisible()
      expect(document.activeElement).toBe(screen.getByTestId('l2-item-2'))

      await userEvent.keyboard('{ArrowDown}')
      await expect.poll(() => document.activeElement).toBe(screen.getByTestId('l2-item-1'))
      await userEvent.keyboard('{ArrowLeft}')
      await expect.poll(() => screen.queryByTestId('l2-item-1')).toBeNull()
      expect(screen.queryByTestId('l1-item-1')).toBeVisible()
      expect(document.activeElement).toBe(screen.getByTestId('l1-item-2'))

      await userEvent.keyboard('{Tab}')
      await expect.poll(() => screen.queryByTestId('l1-item-1')).toBeNull()
      expect(document.activeElement).toBe(screen.getByTestId('after'))
    })

    it('should keep focus inside the menu tree when Tab/Shift+Tab is pressed in a submenu', async () => {
      render(() => (
        <div>
          <button data-testid="before">before</button>
          <VBtn data-testid="top-btn">
            Open
            <VMenu activator="parent">
              <VList>
                <VListItem data-testid="l1-item-1" link>L1-1</VListItem>
                <VListItem data-testid="l1-item-2" link>
                  <span>L1-2</span>
                  <VMenu openOnFocus={ false } activator="parent" openOnHover submenu>
                    <VList>
                      <VListItem data-testid="l2-item-1" link>L2-1</VListItem>
                      <VListItem data-testid="l2-item-2" link>L2-2</VListItem>
                    </VList>
                  </VMenu>
                </VListItem>
              </VList>
            </VMenu>
          </VBtn>
          <button data-testid="after">after</button>
        </div>
      ))

      screen.getByTestId('before').focus()

      await userEvent.keyboard('{Tab}')
      await expect.poll(() => document.activeElement).toBe(screen.getByTestId('top-btn'))

      await userEvent.keyboard('{ArrowDown}')
      await expect.poll(() => document.activeElement).toBe(screen.getByTestId('l1-item-1'))
      await userEvent.keyboard('{ArrowDown}')
      await expect.poll(() => document.activeElement).toBe(screen.getByTestId('l1-item-2'))
      await userEvent.keyboard('{ArrowRight}')
      await expect.poll(() => document.activeElement).toBe(screen.getByTestId('l2-item-1'))

      await userEvent.keyboard('{Tab}')
      await expect.poll(() => screen.queryByTestId('l2-item-1')).toBeNull()
      expect(screen.queryByTestId('l1-item-1')).toBeVisible()
      expect(document.activeElement).toBe(screen.getByTestId('l1-item-2'))

      await userEvent.keyboard('{ArrowRight}')
      await expect.poll(() => document.activeElement).toBe(screen.getByTestId('l2-item-1'))

      await userEvent.keyboard('{Shift>}{Tab}{/Shift}')
      await expect.poll(() => screen.queryByTestId('l2-item-1')).toBeNull()
      expect(screen.queryByTestId('l1-item-1')).toBeVisible()
      expect(document.activeElement).toBe(screen.getByTestId('l1-item-2'))
    })

    // Animations widen the gap between content mount and item layout, which is
    // exactly when the open keystroke used to drop focus, so run with real motion.
    describe('with animations', () => {
      beforeEach(() => commands.setReduceMotionDisabled())

      afterEach(() => commands.setReduceMotionEnabled())

      it('should focus the first submenu item with a single ArrowRight press', async () => {
        render(() => (
          <div>
            <button data-testid="before">before</button>
            <VBtn data-testid="top-btn">
              Open
              <VMenu activator="parent">
                <VList>
                  <VListItem data-testid="l1-item-1" link>L1-1</VListItem>
                  <VListItem data-testid="l1-item-2" link>
                    <span>L1-2</span>
                    <VMenu openOnFocus={ false } activator="parent" openOnHover submenu>
                      <VList>
                        <VListItem data-testid="l2-item-1" link>L2-1</VListItem>
                        <VListItem data-testid="l2-item-2" link>L2-2</VListItem>
                      </VList>
                    </VMenu>
                  </VListItem>
                </VList>
              </VMenu>
            </VBtn>
          </div>
        ))

        screen.getByTestId('top-btn').focus()

        // Each open is a single keypress — no retry. Polling waits for the
        // deferred focus to land, but never re-presses the key.
        await userEvent.keyboard('{ArrowDown}')
        await expect.poll(() => document.activeElement).toBe(screen.getByTestId('l1-item-1'))

        await userEvent.keyboard('{ArrowDown}')
        await expect.poll(() => document.activeElement).toBe(screen.getByTestId('l1-item-2'))

        await userEvent.keyboard('{ArrowRight}')
        await expect.poll(() => document.activeElement).toBe(screen.getByTestId('l2-item-1'))
      })
    })
  })

  describe('gliding activator', () => {
    beforeEach(() => commands.setReduceMotionDisabled())

    afterEach(() => commands.setReduceMotionEnabled())

    it('should settle under the current activator when a position transition is interrupted', async () => {
      const activator = ref<HTMLElement>()

      render(() => (
        <div>
          <style>{ '.glide { transition: left 0.2s linear, top 0.2s linear }' }</style>
          <button data-testid="first" style="position: fixed; top: 100px; left: 100px;">First</button>
          <button data-testid="second" style="position: fixed; top: 100px; left: 400px;">Second</button>
          <VMenu modelValue activator={ activator.value } contentClass="glide" transition={ false }>
            <VSheet data-testid="menu-content" width="100" height="50" />
          </VMenu>
        </div>
      ))

      activator.value = screen.getByTestId('first')
      await expect.poll(() => screen.queryByTestId('menu-content')).toBeVisible()
      await commands.waitStable('.v-overlay__content')
      const settled = screen.getByCSS('.glide').getBoundingClientRect().x

      activator.value = screen.getByTestId('second')
      await wait(50) // for ~25% of 0.2s glide transition
      activator.value = screen.getByTestId('first')

      await expect.poll(() => screen.getByCSS('.glide').getBoundingClientRect().x).toBeCloseTo(settled, 0)
    })
  })

  describe('opening with arrow keys', () => {
    it('should focus the selected item, not the one after it, by default', async () => {
      render(() => (
        <VMenu transition={ false }>
          {{
            activator: ({ props }: any) => <VBtn { ...props } data-testid="activator">Open</VBtn>,
            default: () => (
              <VList selectable selected={['b']}>
                <VListItem value="a" title="Item A" />
                <VListItem value="b" title="Item B" />
                <VListItem value="c" title="Item C" />
              </VList>
            ),
          }}
        </VMenu>
      ))

      screen.getByTestId('activator').focus()
      await userEvent.keyboard('{ArrowDown}')
      await commands.waitStable('.v-list')

      await expect.poll(() => document.activeElement?.textContent?.trim()).toBe('Item B')
    })

    it('should still move relatively on a genuine subsequent keypress', async () => {
      render(() => (
        <VMenu transition={ false }>
          {{
            activator: ({ props }: any) => <VBtn { ...props } data-testid="activator">Open</VBtn>,
            default: () => (
              <VList selectable selected={['b']}>
                <VListItem value="a" title="Item A" />
                <VListItem value="b" title="Item B" />
                <VListItem value="c" title="Item C" />
              </VList>
            ),
          }}
        </VMenu>
      ))

      screen.getByTestId('activator').focus()
      await userEvent.keyboard('{ArrowDown}')
      await commands.waitStable('.v-list')
      await expect.poll(() => document.activeElement?.textContent?.trim()).toBe('Item B')

      await userEvent.keyboard('{ArrowDown}')
      expect(document.activeElement?.textContent?.trim()).toBe('Item C')
    })

    it('should not skip a tab that comes before the list, even though it is also aria-selected', async () => {
      render(() => (
        <VMenu transition={ false }>
          {{
            activator: ({ props }: any) => <VBtn { ...props } data-testid="activator">Open</VBtn>,
            default: () => (
              <>
                <VTabs modelValue="two">
                  <VTab value="one" text="One" />
                  <VTab value="two" text="Two" />
                </VTabs>
                <VList selectable selected={['b']}>
                  <VListItem value="a" title="Item A" />
                  <VListItem value="b" title="Item B" />
                  <VListItem value="c" title="Item C" />
                </VList>
              </>
            ),
          }}
        </VMenu>
      ))

      screen.getByTestId('activator').focus()
      await userEvent.keyboard('{ArrowDown}')
      await commands.waitStable('.v-tabs')

      // "Two" is the natural first focusable element (roving tabindex); the
      // selected list item further down must not hijack focus away from it
      await expect.poll(() => document.activeElement?.textContent?.trim()).toBe('Two')
    })

    it('should not skip a search field that comes before the list', async () => {
      render(() => (
        <VMenu transition={ false }>
          {{
            activator: ({ props }: any) => <VBtn { ...props } data-testid="activator">Open</VBtn>,
            default: () => (
              <>
                <VTextField data-testid="search" label="Search" />
                <VList selectable selected={['b']}>
                  <VListItem value="a" title="Item A" />
                  <VListItem value="b" title="Item B" />
                  <VListItem value="c" title="Item C" />
                </VList>
              </>
            ),
          }}
        </VMenu>
      ))

      screen.getByTestId('activator').focus()
      await userEvent.keyboard('{ArrowDown}')
      await commands.waitStable('.v-list')

      await expect.poll(() => document.activeElement).toBe(screen.getByCSS('[data-testid="search"] input'))
    })
  })

  it('should keep max-height stable when content outgrows the viewport at a fractional devicePixelRatio', async () => {
    const viewportMargin = 12
    const viewportHeight = document.documentElement.clientHeight - viewportMargin * 2
    const fractionalDevicePixels = Math.floor(viewportHeight * 1.5) + 0.25
    vi.stubGlobal('devicePixelRatio', fractionalDevicePixels / viewportHeight)
    try {
      render(() => (
        <VMenu modelValue location="bottom start" transition={ false }>
          {{
            activator: ({ props }: any) => <VBtn { ...props }>Open</VBtn>,
            default: () => <div style="height: 150vh; width: 300px" />,
          }}
        </VMenu>
      ))

      const content = await screen.findByCSS('.v-overlay__content')
      await wait(200)

      const maxHeights = new Set<string>()
      for (let pass = 0; pass < 4; pass++) {
        window.dispatchEvent(new Event('resize'))
        await nextTick()
        maxHeights.add(content.style.maxHeight)
      }

      expect([...maxHeights]).toHaveLength(1)
    } finally {
      vi.unstubAllGlobals()
    }
  })
})
