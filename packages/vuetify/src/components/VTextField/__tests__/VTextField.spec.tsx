import { VTextField } from '../VTextField'

// Utilities
import { mount } from '@vue/test-utils'
import { createVuetify } from '@/framework'

describe('VTextField', () => {
  const vuetify = createVuetify()

  function mountFunction (component: any, options = {}) {
    return mount(component, {
      global: {
        plugins: [vuetify],
      },
      ...options,
    })
  }

  it('has affixed icons', () => {
    const wrapper = mountFunction(
      <VTextField
        prependIcon="$vuetify"
        prependInnerIcon="$vuetify"
        appendInnerIcon="$vuetify"
        appendIcon="$vuetify"
      />
    )

    let el = wrapper.find('.v-input__prepend .v-icon')
    expect(el.attributes('aria-hidden')).toBe('true')
    expect(el.attributes('aria-label')).toBeUndefined()

    el = wrapper.find('.v-field__prepend-inner .v-icon')
    expect(el.attributes('aria-hidden')).toBe('true')
    expect(el.attributes('aria-label')).toBeUndefined()

    el = wrapper.find('.v-field__append-inner .v-icon')
    expect(el.attributes('aria-hidden')).toBe('true')
    expect(el.attributes('aria-label')).toBeUndefined()

    el = wrapper.find('.v-input__append .v-icon')
    expect(el.attributes('aria-hidden')).toBe('true')
    expect(el.attributes('aria-label')).toBeUndefined()
  })

  it('has affixed icons with actions', () => {
    const onClickPrepend = vi.fn()
    const onClickPrependInner = vi.fn()
    const onClickAppendInner = vi.fn()
    const onClickAppend = vi.fn()

    const wrapper = mountFunction(
      <VTextField
        prependIcon="$vuetify"
        prependInnerIcon="$vuetify"
        appendInnerIcon="$vuetify"
        appendIcon="$vuetify"
        onClick:prepend={ onClickPrepend }
        onClick:prependInner={ onClickPrependInner }
        onClick:appendInner={ onClickAppendInner }
        onClick:append={ onClickAppend }
      />
    )

    expect(onClickPrepend).toHaveBeenCalledTimes(0)
    expect(onClickPrependInner).toHaveBeenCalledTimes(0)
    expect(onClickAppendInner).toHaveBeenCalledTimes(0)
    expect(onClickAppend).toHaveBeenCalledTimes(0)

    let el = wrapper.find('.v-input__prepend .v-icon')
    expect(el.attributes('aria-hidden')).toBe('false')
    expect(el.attributes('aria-label')).toBeTruthy()
    el.trigger('click')
    expect(onClickPrepend).toHaveBeenCalledTimes(1)

    el = wrapper.find('.v-field__prepend-inner .v-icon')
    expect(el.attributes('aria-hidden')).toBe('false')
    expect(el.attributes('aria-label')).toBeTruthy()
    el.trigger('click')
    expect(onClickPrependInner).toHaveBeenCalledTimes(1)

    el = wrapper.find('.v-field__append-inner .v-icon')
    expect(el.attributes('aria-hidden')).toBe('false')
    expect(el.attributes('aria-label')).toBeTruthy()
    el.trigger('click')
    expect(onClickAppendInner).toHaveBeenCalledTimes(1)

    el = wrapper.find('.v-input__append .v-icon')
    expect(el.attributes('aria-hidden')).toBe('false')
    expect(el.attributes('aria-label')).toBeTruthy()
    el.trigger('click')
    expect(onClickAppend).toHaveBeenCalledTimes(1)

    expect(onClickPrepend).toHaveBeenCalledTimes(1)
    expect(onClickPrependInner).toHaveBeenCalledTimes(1)
    expect(onClickAppendInner).toHaveBeenCalledTimes(1)
  })

  describe('hide-details behavior', () => {
    it('should not have aria-describedby when hide-details is true', () => {
      const wrapper = mountFunction(
        <VTextField hideDetails />
      )

      const input = wrapper.find('input')
      expect(input.attributes('aria-describedby')).toBeUndefined()

      // Should not have details section
      const details = wrapper.find('.v-input__details')
      expect(details.exists()).toBe(false)
    })

    it('should have aria-describedby when hide-details is false or undefined', () => {
      const wrapper = mountFunction(
        <VTextField id="input-1" />
      )

      const input = wrapper.find('input')
      expect(input.attributes('aria-describedby')).toBe('input-1-messages')

      // Should have details section
      const details = wrapper.find('.v-input__details')
      expect(details.exists()).toBe(true)
      expect(details.attributes('id')).toBe('input-1-messages')
    })

    it('should have aria-describedby when hide-details is "auto" and has messages', () => {
      const wrapper = mountFunction(
        <VTextField
          id="input-2"
          messages={['Hello World!']}
          hideDetails="auto"
        />
      )

      const input = wrapper.find('input')
      expect(input.attributes('aria-describedby')).toBe('input-2-messages')

      // Should have details section with messages
      const details = wrapper.find('.v-input__details')
      expect(details.exists()).toBe(true)
      expect(details.attributes('id')).toBe('input-2-messages')

      const messages = wrapper.find('.v-messages')
      expect(messages.exists()).toBe(true)
    })

    it('should not have aria-describedby when hide-details is "auto" and no messages', () => {
      const wrapper = mountFunction(
        <VTextField
          id="input-3"
          hideDetails="auto"
        />
      )

      const input = wrapper.find('input')
      expect(input.attributes('aria-describedby')).toBeUndefined()

      const details = wrapper.find('.v-input__details')
      expect(details.classes()).toContain('v-input__details--hidden')
    })

    it('should have aria-describedby when hide-details is "auto" and has error messages', () => {
      const wrapper = mountFunction(
        <VTextField
          id="input-4"
          errorMessages={['This field is required']}
          hideDetails="auto"
        />
      )

      const input = wrapper.find('input')
      expect(input.attributes('aria-describedby')).toBe('input-4-messages')

      // Should have details section with error messages
      const details = wrapper.find('.v-input__details')
      expect(details.exists()).toBe(true)
      expect(details.attributes('id')).toBe('input-4-messages')
    })

    it('should not have details when hide-details is "auto" and has counter without focus', async () => {
      const wrapper = mountFunction(
        <VTextField
          id="input-5"
          counter={ 10 }
          hideDetails="auto"
        />
      )

      expect(wrapper.find('.v-input__details').classes()).toContain('v-input__details--hidden')
      expect(wrapper.find('input').attributes('aria-describedby')).toBeUndefined()

      wrapper.find('input').trigger('focus')
      await wrapper.vm.$nextTick()
      expect(wrapper.find('.v-input__details').classes()).not.toContain('v-input__details--hidden')
      expect(wrapper.find('.v-input__details').attributes('id')).toBe('input-5-messages')
    })

    it('should have aria-describedby when hide-details is "auto" and has details slot', () => {
      const wrapper = mountFunction(
        <VTextField
          id="input-6"
          hideDetails="auto"
          v-slots={{
            details: () => <div>Custom details</div>,
          }}
        />
      )

      const input = wrapper.find('input')
      expect(input.attributes('aria-describedby')).toBe('input-6-messages')

      // Should have details section with custom content
      const details = wrapper.find('.v-input__details')
      expect(details.exists()).toBe(true)
      expect(details.attributes('id')).toBe('input-6-messages')
      expect(details.text()).toContain('Custom details')
    })
  })

  it('keeps the counter mounted when counter is toggled off', async () => {
    const wrapper = mountFunction(<VTextField counter />)

    expect(wrapper.find('.v-counter').exists()).toBe(true)

    await wrapper.setProps({ counter: false })
    expect(wrapper.find('.v-counter').exists()).toBe(true)
  })

  it('does not reference a missing label element', () => {
    const wrapper = mountFunction(
      <VTextField aria-label="Items per page" />
    )

    const input = wrapper.find('input')
    expect(wrapper.find('.v-field-label').exists()).toBe(false)
    expect(input.attributes('aria-labelledby')).toBeUndefined()
    expect(input.attributes('aria-label')).toBe('Items per page')
  })
})
