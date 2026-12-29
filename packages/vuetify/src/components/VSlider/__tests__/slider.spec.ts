// Composables
import { useSteps } from '../slider'

type SliderProps = Parameters<typeof useSteps>[0]

describe('useSteps', () => {
  it.each([
    [{ min: 0, max: 10, step: 1 }, 4.4, 4],
    [{ min: 0, max: 10, step: 1 }, 4.5, 5],
    [{ min: 0.1, max: 10, step: 1 }, 4, 4.1],
    [{ min: -1, max: 1, step: 0.1 }, -0.72, -0.7],
    [{ min: 0, max: 1, step: 0.1 }, 0.1 + 0.2, 0.3],
    [{ min: 0, max: 10, step: 1 }, 12, 10],
    [{ min: 5, max: 10, step: 1 }, 2, 5],
    [{ min: '0', max: '10', step: '2' }, '3.2', 4],
  ])('should round to the closest step, props: %o value: %s', (props, value, expected) => {
    const { roundValue } = useSteps(props as SliderProps)

    expect(roundValue(value)).toBe(expected)
  })

  it.each([
    [{ min: 0, max: 104, step: 10 }, 101],
    [{ min: 0, max: 99.4, step: 1 }, 99.2],
    [{ min: 0, max: 99.99, step: 1 }, 99.99],
    [{ min: 0, max: 1249.5, step: 10 }, 1249.5],
    [{ min: 0.5, max: 1.25, step: 0.5 }, 1.25],
  ])('should reach max when it is not on a step, props: %o value: %s', (props, value) => {
    const { roundValue } = useSteps(props as SliderProps)

    expect(roundValue(value)).toBe(props.max)
  })

  it('should not jump to max from the last step', () => {
    const { roundValue } = useSteps({ min: 0, max: 0.3, step: 0.1 } as SliderProps)

    expect(roundValue(0.21)).toBe(0.2)
    expect(roundValue(0.26)).toBe(0.3)
  })
})
