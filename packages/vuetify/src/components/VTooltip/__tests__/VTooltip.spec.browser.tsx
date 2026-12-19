// Components
import { VTooltip } from '../VTooltip'
import { VBtn } from '@/components/VBtn'
import { VDialog } from '@/components/VDialog'
import { VList, VListItem } from '@/components/VList'
import { VMenu } from '@/components/VMenu'

// Directives
import vTooltip from '@/directives/tooltip'

// Utilities
import { render, screen, userEvent, wait } from '@test'
import { ref } from 'vue'

function dispatchTouch (type: string, target: Element) {
  const touch = new Touch({ identifier: 1, target, clientX: 10, clientY: 10 })
  target.dispatchEvent(new TouchEvent(type, {
    bubbles: true,
    cancelable: true,
    touches: type === 'touchend' ? [] : [touch],
    changedTouches: [touch],
  }))
}

describe('VTooltip', () => {
  it('should describe the activator with the tooltip text after closing', async () => {
    render(() => (
      <VBtn data-testid="activator">
        Save
        <VTooltip activator="parent" openDelay={ 0 } closeDelay={ 0 } text="Saves the draft" />
      </VBtn>
    ))

    const activator = screen.getByTestId('activator')
    await userEvent.hover(activator)
    await expect.poll(() => screen.queryByRole('tooltip')).toHaveTextContent('Saves the draft')
    await userEvent.unhover(activator)
    await expect.poll(() => screen.queryByRole('tooltip')).toBeNull()

    const description = document.getElementById(activator.getAttribute('aria-describedby')!)
    expect(description).toHaveAttribute('role', 'tooltip')
    expect(description).toHaveTextContent('Saves the draft')
  })

  it('should describe the activator with a custom content id', async () => {
    render(() => (
      <VBtn data-testid="activator">
        Save
        <VTooltip activator="parent" contentProps={{ id: 'my-tip' }} openDelay={ 0 } text="Saves the draft" />
      </VBtn>
    ))

    const activator = screen.getByTestId('activator')
    await userEvent.hover(activator)
    await expect.poll(() => screen.queryByRole('tooltip')).toHaveTextContent('Saves the draft')

    expect(activator).toHaveAttribute('aria-describedby', 'my-tip')
    expect(screen.getByRole('tooltip')).toHaveAttribute('id', 'my-tip')
  })

  it('should not focus the activator after closing on mouseleave', async () => {
    render(() => (
      <VList>
        <VListItem data-testid="item" link title="Item">
          <VTooltip activator="parent" openDelay={ 0 } closeDelay={ 0 }>Tooltip</VTooltip>
        </VListItem>
        <VListItem link title="Other" data-testid="other" />
      </VList>
    ))

    const item = screen.getByTestId('item')
    await userEvent.hover(item)
    await expect.poll(() => screen.queryByCSS('.v-tooltip .v-overlay__content')).toBeVisible()

    await userEvent.unhover(item)
    await expect.poll(() => screen.queryByCSS('.v-tooltip .v-overlay__content')).not.toBeVisible()
    await expect.poll(() => document.activeElement).not.toBe(item)
  })

  it('should not focus the activator after closing on mouseleave while another menu is open', async () => {
    render(() => (
      <div>
        <VBtn data-testid="tooltip-btn">
          Hover me
          <VTooltip activator="parent" openDelay={ 0 } closeDelay={ 0 }>Tooltip</VTooltip>
        </VBtn>
        <VBtn data-testid="menu-btn">
          Open menu
          <VMenu activator="parent">
            <VList>
              <VListItem link title="Item" />
            </VList>
          </VMenu>
        </VBtn>
      </div>
    ))

    await userEvent.click(screen.getByTestId('menu-btn'))
    await expect.poll(() => screen.queryByCSS('.v-menu .v-overlay__content')).toBeVisible()

    const tooltipBtn = screen.getByTestId('tooltip-btn')
    await userEvent.hover(tooltipBtn)
    await expect.poll(() => screen.queryByCSS('.v-tooltip .v-overlay__content')).toBeVisible()

    await userEvent.unhover(tooltipBtn)
    await wait(100)

    expect(screen.queryByCSS('.v-tooltip .v-overlay__content')).not.toBeVisible()
    expect(document.activeElement).not.toBe(tooltipBtn)
    // the menu should remain open
    expect(screen.queryByCSS('.v-menu .v-overlay__content')).toBeVisible()
  })

  it('should not open on tap', async () => {
    render(() => (
      <VBtn data-testid="btn">
        Tap me
        <VTooltip activator="parent" openDelay={ 0 } closeDelay={ 0 }>Tooltip</VTooltip>
      </VBtn>
    ))

    const btn = screen.getByTestId('btn')
    await expect.poll(() => btn).toHaveAttribute('aria-describedby')
    dispatchTouch('touchstart', btn)
    dispatchTouch('touchend', btn)
    btn.dispatchEvent(new MouseEvent('mouseenter'))
    btn.click()

    await wait(700)
    expect(screen.getByCSS('.v-tooltip .v-overlay__content')).not.toBeVisible()
  })

  it('should open on long press and close after release', async () => {
    render(() => (
      <VBtn data-testid="btn">
        Hold me
        <VTooltip activator="parent" openDelay={ 0 } closeDelay={ 0 }>Tooltip</VTooltip>
      </VBtn>
    ))

    const btn = screen.getByTestId('btn')
    await expect.poll(() => btn).toHaveAttribute('aria-describedby')
    dispatchTouch('touchstart', btn)

    const content = screen.getByCSS('.v-tooltip .v-overlay__content')
    await expect.poll(() => content).toBeVisible()
    await wait(2000)
    expect(content).toBeVisible()

    dispatchTouch('touchend', btn)
    await expect.poll(() => content, { timeout: 3000 }).not.toBeVisible()
  })

  it('should stay open while hovered with a mouse', async () => {
    render(() => (
      <VBtn data-testid="btn">
        Hover me
        <VTooltip activator="parent" openDelay={ 0 } closeDelay={ 0 }>Tooltip</VTooltip>
      </VBtn>
    ))

    await userEvent.hover(screen.getByTestId('btn'))

    const content = screen.getByCSS('.v-tooltip .v-overlay__content')
    await expect.poll(() => content).toBeVisible()
    await wait(2000)
    expect(content).toBeVisible()
  })

  it('should position at target="parent" when initially open', async () => {
    render(() => (
      <div style="padding: 200px">
        <VBtn data-testid="btn">
          Button
          <VTooltip target="parent" modelValue location="bottom">Tooltip</VTooltip>
        </VBtn>
      </div>
    ))

    const content = screen.getByCSS('.v-tooltip .v-overlay__content')
    await expect.poll(() => content.getBoundingClientRect().top).toBeGreaterThanOrEqual(
      screen.getByTestId('btn').getBoundingClientRect().bottom
    )
  })

  it('should close before the dialog below it on Escape', async () => {
    const dialog = ref(true)
    render(() => (
      <VDialog v-model={ dialog.value }>
        <VBtn data-testid="other">Other</VBtn>
        <VBtn data-testid="btn">
          Button
          <VTooltip activator="parent" text="Tooltip" />
        </VBtn>
      </VDialog>
    ))

    const other = await screen.findByTestId('other')
    await expect.poll(() => other).toBeVisible()
    other.focus()
    await userEvent.tab()
    await expect.poll(() => screen.getByTestId('btn')).toHaveFocus()
    await expect.poll(() => screen.getByText('Tooltip')).toBeVisible()

    await userEvent.keyboard('{Escape}')
    await expect.poll(() => screen.getByText('Tooltip')).not.toBeVisible()
    expect(dialog.value).toBe(true)

    await userEvent.keyboard('{Escape}')
    await expect.poll(() => dialog.value).toBe(false)
  })

  it('should let Escape reach the dialog when pinned with model-value', async () => {
    const dialog = ref(true)
    render(() => (
      <VDialog v-model={ dialog.value }>
        <VBtn>
          Button
          <VTooltip activator="parent" modelValue text="Tooltip" />
        </VBtn>
      </VDialog>
    ))

    await expect.poll(() => screen.getByText('Tooltip')).toBeVisible()
    await userEvent.keyboard('{Escape}')
    await expect.poll(() => dialog.value).toBe(false)
  })

  it('should give each directive tooltip a unique id', async () => {
    render({
      directives: { vTooltip },
      setup: () => () => (
        <div>
          <button v-tooltip="A" data-testid="a">A</button>
          <button v-tooltip="B" data-testid="b">B</button>
        </div>
      ),
    })

    const describedBy = (id: string) => screen.getByTestId(id).getAttribute('aria-describedby')
    await expect.poll(() => describedBy('a')).toBeTruthy()
    expect(describedBy('a')).not.toBe(describedBy('b'))
  })
})
