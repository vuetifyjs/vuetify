// Directives
import vDrag from '../'
import vDrop from '../../drop'

// Utilities
import { commands, render, screen } from '@test'
import { shallowRef } from 'vue'

// Types
import type { DragState } from '../'

function center (el: Element) {
  const rect = el.getBoundingClientRect()
  return [rect.left + rect.width / 2, rect.top + rect.height / 2] as [number, number]
}

describe('v-drag', () => {
  it('should snap to the grid and keep the position written back in onEnd', async () => {
    const position = shallowRef({ x: 0, y: 0 })

    render({
      directives: { vDrag },
      setup () {
        return () => (
          <div style="position: relative; width: 400px; height: 200px">
            <div
              v-drag={{ position: position.value, grid: 16, onEnd: (s: DragState) => position.value = { x: s.x, y: s.y } }}
              data-testid="box"
              style="width: 40px; height: 40px"
            />
          </div>
        )
      },
    })

    const box = screen.getByTestId('box')
    const [x, y] = center(box)
    await commands.mouseDrag([x, y], [x + 20, y + 10], [x + 50, y + 21])

    await expect.poll(() => position.value).toEqual({ x: 48, y: 16 })
    await expect.poll(() => box.style.translate).toBe('48px 16px')
  })

  it('should keep a drag alive when the source re-renders with new data', async () => {
    const dragging = shallowRef(false)
    const onDrop = vi.fn()
    const onEnd = vi.fn()

    render({
      directives: { vDrag, vDrop },
      setup () {
        return () => (
          <div style="display: flex; gap: 40px">
            <div
              v-drag={{ data: { id: 1 }, onStart: () => { dragging.value = true }, onEnd }}
              data-testid="source"
              style="width: 60px; height: 30px"
            >
              { dragging.value ? 'dragging' : 'idle' }
            </div>
            <div v-drop={{ onDrop }} data-testid="zone" style="width: 120px; height: 120px" />
          </div>
        )
      },
    })

    const [sx, sy] = center(screen.getByTestId('source'))
    const [zx, zy] = center(screen.getByTestId('zone'))
    await commands.mouseDrag([sx, sy], [sx + 10, sy], [zx, zy])

    await expect.poll(() => onEnd).toHaveBeenCalledTimes(1)
    expect(onDrop).toHaveBeenLastCalledWith({ source: 'drag', data: { id: 1 } }, expect.objectContaining({ x: 30, y: 45 }))
    expect(onEnd).toHaveBeenLastCalledWith(expect.objectContaining({ dropped: true }))
  })

  it('should keep the handle attribute when the element re-renders its classes', async () => {
    const dragging = shallowRef(false)

    render({
      directives: { vDrag },
      setup () {
        return () => (
          <div style="position: relative; width: 400px; height: 200px">
            <div
              v-drag={{ onStart: () => { dragging.value = true }, onEnd: () => { dragging.value = false } }}
              class={ dragging.value ? 'lifted' : 'resting' }
              data-testid="box"
              style="width: 40px; height: 40px"
            />
          </div>
        )
      },
    })

    const box = screen.getByTestId('box')
    const [x, y] = center(box)
    await commands.mouseDrag([x, y], [x + 20, y], [x + 50, y])

    await expect.poll(() => box.className).toContain('resting')
    expect(box).toHaveAttribute('data-v-drag-handle')
  })
})
