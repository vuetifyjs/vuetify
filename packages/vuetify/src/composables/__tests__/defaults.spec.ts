// Components
import { VBtn } from '@/components/VBtn'
import { VDefaultsProvider } from '@/components/VDefaultsProvider'

// Composables
import { useDefaults } from '@/composables/defaults'

// Utilities
import { mount } from '@vue/test-utils'
import { computed, defineComponent, h, nextTick, shallowRef, watch } from 'vue'
import { createVuetify } from '@/framework'

describe('defaults', () => {
  it('applies global default class and style', () => {
    const vuetify = createVuetify({
      defaults: {
        VBtn: {
          class: 'foobar',
          style: 'color: red;',
        },
      },
    })

    const wrapper = mount<any>(VBtn, {
      global: {
        plugins: [vuetify],
      },
    })

    expect(wrapper.classes()).toContain('foobar')
    expect(wrapper.attributes('style')).toContain('color: red;')
  })

  it('prefers local styles', () => {
    const vuetify = createVuetify({
      defaults: {
        VBtn: {
          class: 'foobar',
          style: 'color: red; background: red;',
        },
      },
    })

    const wrapper = mount<any>(VBtn, {
      props: {
        class: 'baz',
        style: 'background: blue; caret-color: blue;',
      },
      global: {
        plugins: [vuetify],
      },
    })

    expect(wrapper.classes()).toContain('foobar')
    expect(wrapper.classes()).toContain('baz')
    expect(wrapper.attributes('style')).toContain('color: red;')
    expect(wrapper.attributes('style')).toContain('background: blue;')
    expect(wrapper.attributes('style')).toContain('caret-color: blue;')
  })

  it.each([
    ['inherited', Object.create({ disabled: true })],
    ['non-enumerable', Object.defineProperty({}, 'disabled', { value: true })],
  ])('applies %s default properties', (_, defaults) => {
    const vuetify = createVuetify({ defaults: { VBtn: defaults } })
    const wrapper = mount(VBtn, { global: { plugins: [vuetify] } })

    expect(wrapper.attributes('disabled')).toBeDefined()
  })

  it('restores an inherited color when an explicit color becomes undefined', async () => {
    const vuetify = createVuetify({ defaults: { VBtn: { color: 'primary' } } })
    const wrapper = mount(VBtn, { global: { plugins: [vuetify] } })

    expect(wrapper.classes()).toContain('bg-primary')
    await wrapper.setProps({ color: 'secondary' })
    expect(wrapper.classes()).toContain('bg-secondary')
    await wrapper.setProps({ color: undefined })
    expect(wrapper.classes()).toContain('bg-primary')
  })

  it('keeps an override when the inherited default initially matches it', async () => {
    const disabled = shallowRef(false)
    const override = shallowRef(false)
    const vuetify = createVuetify({ defaults: { VBtn: { disabled } } })
    const wrapper = mount(() => h(VBtn, override.value ? { disabled: false } : {}), {
      global: { plugins: [vuetify] },
    })
    const button = wrapper.get('button')
    expect(button.element.disabled).toBe(false)

    override.value = true
    await nextTick()
    disabled.value = true
    await nextTick()
    expect(button.element.disabled).toBe(false)

    override.value = false
    await nextTick()
    expect(button.element.disabled).toBe(true)
  })

  it('updates computed defaults when Vue resolves an override to the same value', async () => {
    const vuetify = createVuetify({
      defaults: { Probe: { disabled: true }, global: { startAngle: 90 } },
    })
    const overrides = shallowRef<{ disabled?: boolean, 'start-angle'?: number }>({ 'start-angle': 0 })
    const angles: number[] = []
    const disabledOnOverride: boolean[] = []
    const disabledOnAngleChange: boolean[] = []
    const Probe = defineComponent({
      name: 'Probe',
      props: { disabled: Boolean, startAngle: { type: Number, default: 0 } },
      setup (props) {
        const defaults = useDefaults(props)
        const disabled = computed(() => defaults.disabled)
        const angle = computed(() => defaults.startAngle)
        watch(angle, value => angles.push(value), { immediate: true })
        watch(overrides, () => disabledOnOverride.push(defaults.disabled))
        watch(() => props.startAngle, () => disabledOnAngleChange.push(disabled.value))
        return () => h('button', { disabled: disabled.value })
      },
    })

    const wrapper = mount(() => h(Probe, overrides.value), {
      global: { plugins: [vuetify] },
    })
    const button = wrapper.get('button')
    expect(button.element.disabled).toBe(true)

    overrides.value = { disabled: false }
    await nextTick()
    expect(button.element.disabled).toBe(false)

    overrides.value = { 'start-angle': 45 }
    await nextTick()
    overrides.value = { disabled: false }
    await nextTick()

    expect(angles).toEqual([0, 90, 45, 90])
    expect(disabledOnOverride).toEqual([false, true, false])
    expect(disabledOnAngleChange).toEqual([true, false])
  })

  it('keeps an unchanged default stable for synchronous watchers during a prop update', async () => {
    const vuetify = createVuetify({ defaults: { Probe: { max: 100 } } })
    const changes: number[] = []
    const Probe = defineComponent({
      name: 'Probe',
      props: { value: Number, max: { type: Number, default: 0 } },
      setup (props) {
        const defaults = useDefaults(props)
        watch(() => defaults.max, value => changes.push(value), { flush: 'sync' })
        return () => h('progress', { value: props.value, max: defaults.max })
      },
    })
    const wrapper = mount(Probe, {
      props: { value: 10 },
      global: { plugins: [vuetify] },
    })

    await wrapper.setProps({ value: 35, max: 100 })
    expect(changes).toEqual([])
    await wrapper.setProps({ value: 50, max: 150 })
    expect(changes).toEqual([150])
  })

  it.each([false, true])('forwards useDefaults through a nested provider (scoped: %s)', async scoped => {
    const vuetify = createVuetify({ defaults: { Owner: { disabled: true } } })
    const override = shallowRef(false)
    const Owner = defineComponent({
      name: 'Owner',
      setup () {
        const defaults = { VBtn: useDefaults() }
        return () => h(VDefaultsProvider, { defaults, scoped }, () =>
          h(VBtn, override.value ? { disabled: false } : {})
        )
      },
    })

    const wrapper = mount(Owner, { global: { plugins: [vuetify] } })
    const button = wrapper.get('button')
    expect(button.element.disabled).toBe(true)

    override.value = true
    await nextTick()
    expect(button.element.disabled).toBe(false)

    override.value = false
    await nextTick()
    expect(button.element.disabled).toBe(true)
  })

  it.each([false, true])('keeps nested root defaults under a provideDefaults ancestor (ancestor: %s)', hasAncestor => {
    const vuetify = createVuetify({
      defaults: {
        Owner: {
          VMenu: {
            Probe: { color: 'primary' },
          },
        },
      },
    })

    const Probe = defineComponent({
      name: 'Probe',
      props: { color: String },
      setup (props) {
        const _props = useDefaults(props, 'Probe')
        return () => h('div', { 'data-color': _props.color || 'red' })
      },
    })

    const Owner = defineComponent({
      name: 'Owner',
      setup (props) {
        useDefaults(props, 'Owner')
        return () => h(VDefaultsProvider, { root: 'VMenu' }, () => h(Probe))
      },
    })

    const wrapper = mount(
      hasAncestor
        ? defineComponent(() => () => h(VDefaultsProvider, { defaults: { Unrelated: { foo: 'bar' } } }, () => h(Owner)))
        : Owner,
      { global: { plugins: [vuetify] } },
    )

    expect(wrapper.find('[data-color]').attributes('data-color')).toBe('primary')
  })

  it('drops an ancestor contextual default from reset content', () => {
    const vuetify = createVuetify({
      defaults: {
        Probe: { color: 'global' },
        Container: {
          Probe: { color: 'contextual' },
        },
      },
    })

    const Probe = defineComponent({
      name: 'Probe',
      props: { color: String },
      setup (props) {
        const _props = useDefaults(props, 'Probe')
        return () => h('div', { 'data-color': _props.color || 'red' })
      },
    })

    const Container = defineComponent({
      name: 'Container',
      setup (props) {
        useDefaults(props, 'Container')
        return () => h(VDefaultsProvider, { root: 'VMenu' }, () => h(Probe))
      },
    })

    const wrapper = mount(Container, { global: { plugins: [vuetify] } })

    expect(wrapper.find('[data-color]').attributes('data-color')).toBe('global')
  })
})
