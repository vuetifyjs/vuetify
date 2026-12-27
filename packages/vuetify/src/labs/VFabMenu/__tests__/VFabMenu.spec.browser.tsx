// Components
import { VFabMenu, VFabMenuItem } from '..'
import { VFab } from '@/components/VFab'

// Utilities
import { render, screen, userEvent } from '@test'

describe('VFabMenu', () => {
  function setup () {
    const onSelect = vi.fn()

    render(() => (
      <div style="position: relative; height: 400px;">
        <button>before</button>
        <VFab location="bottom end" absolute>
          <span>Create</span>
          <VFabMenu>
            <VFabMenuItem text="Note" onClick={ () => onSelect('Note') } />
            <VFabMenuItem text="List" disabled />
            <VFabMenuItem text="Photo" onClick={ () => onSelect('Photo') } />
          </VFabMenu>
        </VFab>
        <button>after</button>
      </div>
    ))

    return { activator: screen.getByRole('button', { name: 'Create' }), onSelect }
  }

  it('should move through items in reading order and on-screen order', async () => {
    const { activator } = setup()

    await userEvent.click(activator)
    await expect.element(activator).toHaveAttribute('aria-expanded', 'true')

    await userEvent.tab()
    await expect.element(screen.getByRole('button', { name: 'Note' })).toHaveFocus()

    await userEvent.keyboard('{ArrowDown}')
    await expect.element(screen.getByRole('button', { name: 'Photo' })).toHaveFocus()

    await userEvent.keyboard('{ArrowDown}')
    await expect.element(activator).toHaveFocus()

    await userEvent.keyboard('{ArrowUp}')
    await expect.element(screen.getByRole('button', { name: 'Photo' })).toHaveFocus()
  })

  it('should close and return focus on Escape and on item activation', async () => {
    const { activator, onSelect } = setup()

    await userEvent.click(activator)
    await userEvent.keyboard('{ArrowUp}')
    await userEvent.keyboard('{Escape}')
    await expect.element(activator).toHaveAttribute('aria-expanded', 'false')
    await expect.element(activator).toHaveFocus()

    await userEvent.keyboard('{Enter}')
    await userEvent.keyboard('{ArrowUp}')
    await userEvent.keyboard('{Enter}')
    expect(onSelect).toHaveBeenCalledWith('Photo')
    await expect.element(activator).toHaveAttribute('aria-expanded', 'false')
    await expect.element(activator).toHaveFocus()
  })

  it('should close without moving focus when focus or a click leaves the menu', async () => {
    const { activator } = setup()

    await userEvent.click(activator)
    await userEvent.tab({ shift: true })
    await expect.element(activator).toHaveAttribute('aria-expanded', 'false')

    await userEvent.click(activator)
    await userEvent.click(screen.getByRole('button', { name: 'after' }))
    await expect.element(activator).toHaveAttribute('aria-expanded', 'false')
    await expect.element(screen.getByRole('button', { name: 'after' })).toHaveFocus()
  })

  it('should keep closed items out of the tab order', async () => {
    const { activator } = setup()

    await userEvent.click(screen.getByRole('button', { name: 'before' }))
    await userEvent.tab()
    await expect.element(activator).toHaveFocus()
    await userEvent.tab()
    await expect.element(screen.getByRole('button', { name: 'after' })).toHaveFocus()
  })
})
