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

  it('restores an inherited color when an explicit color becomes undefined', async () => {
    const vuetify = createVuetify({ defaults: { VBtn: { color: 'primary' } } })
    const wrapper = mount(VBtn, { global: { plugins: [vuetify] } })

    expect(wrapper.classes()).toContain('bg-primary')
    await wrapper.setProps({ color: 'secondary' })
    expect(wrapper.classes()).toContain('bg-secondary')
    await wrapper.setProps({ color: undefined })
    expect(wrapper.classes()).toContain('bg-primary')
  })

  it('updates computed values when adding or removing overrides that match Vue prop defaults', async () => {
    const vuetify = createVuetify({
      defaults: { Probe: { disabled: true }, global: { startAngle: 90 } },
    })
    const angles: number[] = []
    const disabledOnAngleChange: boolean[] = []
    const Probe = defineComponent({
      name: 'Probe',
      props: { disabled: Boolean, startAngle: { type: Number, default: 0 } },
      setup (props) {
        const defaults = useDefaults(props)
        const disabled = computed(() => defaults.disabled)
        const angle = computed(() => defaults.startAngle)
        watch(angle, value => angles.push(value))
        watch(() => props.startAngle, () => disabledOnAngleChange.push(disabled.value))
        return () => h('button', { disabled: disabled.value }, angle.value)
      },
    })

    const overrides = shallowRef<{ disabled?: boolean, 'start-angle'?: number }>({ 'start-angle': 0 })
    const wrapper = mount(() => h(Probe, overrides.value), {
      global: { plugins: [vuetify] },
    })
    const button = wrapper.get('button')
    expect(button.element.disabled).toBe(true)
    expect(button.text()).toBe('0')

    overrides.value = { disabled: false }
    await nextTick()
    expect(button.element.disabled).toBe(false)
    expect(button.text()).toBe('90')

    overrides.value = { 'start-angle': 45 }
    await nextTick()
    expect(button.element.disabled).toBe(true)
    expect(button.text()).toBe('45')

    overrides.value = { disabled: false }
    await nextTick()
    expect(button.element.disabled).toBe(false)
    expect(button.text()).toBe('90')
    expect(angles).toEqual([90, 45, 90])
    expect(disabledOnAngleChange).toEqual([true, false])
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
