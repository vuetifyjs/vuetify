// Components
import { VSparkline } from '../VSparkline'

// Utilities
import { render } from '@test'

const HEIGHT = 75

function renderBars (props: Record<string, unknown>) {
  const { container } = render(() => (
    <VSparkline type="bar" height={ HEIGHT } { ...props } />
  ))

  return Array.from(container.querySelectorAll('clipPath rect'), rect => {
    const top = Number(rect.getAttribute('y'))
    const bottom = top + Number(rect.getAttribute('height'))
    return [Math.max(0, top), Math.min(HEIGHT, bottom)].map(Math.round)
  })
}

describe('VBarline', () => {
  it('should draw bars from the bottom when min is above zero', () => {
    expect(renderBars({ modelValue: [10, 20, 30, 40], min: 10 }))
      .toEqual([[75, 75], [50, 75], [25, 75], [0, 75]])
    expect(renderBars({ modelValue: [15, 25], min: 10, max: 40 }))
      .toEqual([[63, 75], [38, 75]])
  })

  it('should draw bars from zero when min is below zero', () => {
    expect(renderBars({ modelValue: [-10, 40], min: -10 }))
      .toEqual([[60, 75], [0, 60]])
  })
})
