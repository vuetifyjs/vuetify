// Composables
import { makeValidationProps, useValidation } from '../validation'

// Utilities
import { mount } from '@vue/test-utils'
import { defineComponent, nextTick } from 'vue'

// Types
import type { ValidationProps } from '../validation'

describe('validation', () => {
  function mountFunction (props: Partial<ValidationProps> = {}) {
    return mount(defineComponent({
      props: makeValidationProps(),
      emits: ['update:modelValue'],
      setup (props) {
        return useValidation(props, 'validation')
      },
      render: () => {}, // eslint-disable-line vue/require-render-return
    }), { props })
  }

  it('should keep the latest validation result when async rules finish out of order', async () => {
    let resolveFirst!: (result: string) => void
    const firstResult = new Promise<string>(resolve => { resolveFirst = resolve })
    const rule = vi.fn()
      .mockReturnValueOnce(firstResult)
      .mockResolvedValue(true)
    const wrapper = mountFunction({
      rules: [rule],
      validateOn: 'input lazy',
    })

    await wrapper.setProps({ modelValue: 'invalid' })
    expect(wrapper.vm.isValidating).toBe(true)

    await wrapper.setProps({ modelValue: 'valid' })
    await Promise.resolve()
    await nextTick()
    expect(wrapper.vm.isValid).toBe(true)

    resolveFirst('Invalid value')
    await Promise.resolve()
    await nextTick()
    expect(wrapper.vm.errorMessages).toEqual([])
    expect(wrapper.vm.isValid).toBe(true)
  })

  it('should keep validating while the latest async rule is pending', async () => {
    let resolveFirst!: (result: boolean) => void
    let resolveSecond!: (result: boolean) => void
    const firstResult = new Promise<boolean>(resolve => { resolveFirst = resolve })
    const secondResult = new Promise<boolean>(resolve => { resolveSecond = resolve })
    const rule = vi.fn()
      .mockReturnValueOnce(firstResult)
      .mockReturnValueOnce(secondResult)
    const wrapper = mountFunction({
      rules: [rule],
      validateOn: 'input lazy',
    })

    await wrapper.setProps({ modelValue: 'first' })
    await wrapper.setProps({ modelValue: 'second' })
    resolveFirst(true)
    await Promise.resolve()
    await nextTick()
    expect(wrapper.vm.isValidating).toBe(true)

    resolveSecond(true)
    await Promise.resolve()
    await nextTick()
    expect(wrapper.vm.isValidating).toBe(false)
    expect(wrapper.vm.isValid).toBe(true)
  })

  it('should discard a pending async result when lazy validation is reset', async () => {
    let resolveRule!: (result: string) => void
    const result = new Promise<string>(resolve => { resolveRule = resolve })
    const wrapper = mountFunction({
      rules: [() => result],
      validateOn: 'input lazy',
    })

    await wrapper.setProps({ modelValue: 'invalid' })
    expect(wrapper.vm.isValidating).toBe(true)

    await wrapper.vm.resetValidation()
    expect(wrapper.vm.isValidating).toBe(false)

    resolveRule('Invalid value')
    await Promise.resolve()
    await nextTick()
    expect(wrapper.vm.errorMessages).toEqual([])
    expect(wrapper.vm.isPristine).toBe(true)
  })

  it.each([
    ['', [], []],
    ['', ['foo'], ['foo']],
    ['', [(v: any) => !!v || 'foo'], ['foo']],
    ['', [(v: any) => !!v || ''], ['']],
    ['', [(v: any) => Promise.resolve(!!v || 'fizz')], ['fizz']],
    ['', [(v: any) => new Promise<boolean | string>(resolve => resolve(!!v || 'buzz'))], ['buzz']],
    ['foo', [(v: any) => v === 'foo' || 'bar'], []],
    ['foo', [(v: any) => v === 'bar' || 'fizz'], ['fizz']],
    ['foo', [(v: any) => v === 'bar'], ['']],
  ])('should validate rules and return array of errorMessages %#', async (modelValue, rules, expected) => {
    const props = { rules, modelValue }
    const wrapper = mountFunction(props)

    expect(wrapper.vm.errorMessages).toEqual([])
    await wrapper.vm.validate()
    expect(wrapper.vm.errorMessages).toEqual(expected)
  })

  it.each([
    [undefined, 1],
    [0, 0],
    [1, 1],
    [2, 2],
    [3, 3],
    [4, 4],
    [5, 4],
  ])('only validate up to the maximum error count %s', async (maxErrors, expected) => {
    const wrapper = mountFunction({
      maxErrors,
      rules: ['foo', 'bar', 'fizz', 'buzz'],
    })

    await wrapper.vm.validate()

    expect(wrapper.vm.errorMessages).toHaveLength(expected)
  })

  it.each([
    [undefined, 1],
    [0, 0],
    [1, 1],
    [2, 2],
    [3, 3],
    [4, 4],
    [5, 4],
  ])('only display up to the maximum error count %s', async (maxErrors, expected) => {
    const wrapper = mountFunction({
      maxErrors,
      errorMessages: ['foo', 'bar', 'fizz', 'buzz'],
    })

    await wrapper.vm.validate()

    expect(wrapper.vm.errorMessages).toHaveLength(expected)
  })

  it.each([
    [undefined, ['foo']],
    [0, []],
    [1, ['foo']],
    [2, ['foo']],
  ])('should not trim error message if passed as text', async (maxErrors, expected) => {
    const wrapper = mountFunction({
      maxErrors,
      errorMessages: 'foo',
    })

    await wrapper.vm.validate()

    expect(wrapper.vm.errorMessages).toStrictEqual(expected)
  })

  it('should warn the user when using an improper rule fn', async () => {
    const rule = (v: any) => !!v || 1234
    const wrapper = mountFunction({
      rules: [rule as any],
    })

    await wrapper.vm.validate()

    expect(`${1234} is not a valid value. Rule functions must return boolean true or a string.`).toHaveBeenTipped()
  })

  it('should update isPristine when using the validate and reset methods', async () => {
    const wrapper = mountFunction({
      rules: [(v: any) => v === 'foo' || 'bar'],
      modelValue: '',
    })

    await nextTick()

    expect(wrapper.vm.isPristine).toBe(true)
    expect(wrapper.vm.isValid).toBeNull()

    await wrapper.vm.validate()

    expect(wrapper.vm.isPristine).toBe(false)
    expect(wrapper.vm.isValid).toBe(false)

    await wrapper.setProps({ modelValue: 'fizz' })

    await nextTick()
    await wrapper.vm.validate()

    expect(wrapper.vm.isPristine).toBe(false)
    expect(wrapper.vm.isValid).toBe(false)

    await wrapper.setProps({ modelValue: 'foo' })

    await nextTick()
    await wrapper.vm.validate()

    expect(wrapper.vm.isPristine).toBe(false)
    expect(wrapper.vm.isValid).toBe(true)

    wrapper.vm.reset()
    await nextTick() // model update
    await nextTick() // await rules

    expect(wrapper.vm.isPristine).toBe(true)
    expect(wrapper.vm.isValid).toBeNull()
  })

  it('should validate when the value is cleared to null while focused', async () => {
    const wrapper = mountFunction({
      rules: [(v: any) => !!v || 'required'],
      modelValue: 1,
      focused: true,
    })

    await nextTick()

    expect(wrapper.vm.errorMessages).toEqual([])

    await wrapper.setProps({ modelValue: null })
    await nextTick()

    expect(wrapper.vm.errorMessages).toEqual(['required'])
    expect(wrapper.vm.isValid).toBe(false)
  })

  it('should return valid if no rules are set', async () => {
    const wrapper = mountFunction()

    expect(wrapper.vm.isValid).toBe(true)

    await wrapper.setProps({ rules: [] })

    expect(wrapper.vm.isValid).toBe(true)

    await wrapper.setProps({ error: true })

    expect(wrapper.vm.isValid).toBe(false)
  })

  it('should return invalid if error is manually set', async () => {
    const wrapper = mountFunction({
      error: true,
    })

    expect(wrapper.vm.isValid).toBe(false)

    await wrapper.setProps({ error: false, errorMessages: ['error'] })

    expect(wrapper.vm.isValid).toBe(false)

    await wrapper.setProps({ errorMessages: [] })

    expect(wrapper.vm.isValid).toBe(true)
  })
})
