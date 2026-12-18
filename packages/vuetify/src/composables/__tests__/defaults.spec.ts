// Components
import { VBtn } from '@/components/VBtn'
import { VDefaultsProvider } from '@/components/VDefaultsProvider'

// Composables
import { useDefaults } from '@/composables/defaults'

// Utilities
import { mount } from '@vue/test-utils'
import { defineComponent, h, nextTick, shallowRef } from 'vue'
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

describe('defaults with props passed after mount', () => {
  it('should override an inherited default when the prop starts being passed with the same resolved value', async () => {
    const vuetify = createVuetify()
    const passed = shallowRef(false)

    const wrapper = mount(() => h(VDefaultsProvider, { defaults: { VBtn: { disabled: true } } }, () =>
      h(VBtn, passed.value ? { disabled: false } : {})
    ), { global: { plugins: [vuetify] } })

    expect(wrapper.find('button').attributes('disabled')).toBeDefined()

    passed.value = true
    await nextTick()
    expect(wrapper.find('button').attributes('disabled')).toBeUndefined()

    passed.value = false
    await nextTick()
    expect(wrapper.find('button').attributes('disabled')).toBeDefined()
  })
})

describe('defaults shared between instances', () => {
  const Probe = defineComponent({
    name: 'Probe',
    props: { color: String, size: String },
    setup (props) {
      const _props = useDefaults(props, 'Probe')
      return () => h('div', { class: 'probe', 'data-color': _props.color, 'data-size': _props.size })
    },
  })

  it('keeps instances under different providers independent', () => {
    const vuetify = createVuetify()

    const wrapper = mount(() => [
      h(VDefaultsProvider, { defaults: { Probe: { color: 'red' } } }, () => [h(Probe), h(Probe)]),
      h(VDefaultsProvider, { defaults: { Probe: { color: 'blue' } } }, () => [h(Probe), h(Probe, { color: 'green' })]),
    ], { global: { plugins: [vuetify] } })

    expect(wrapper.findAll('.probe').map(el => el.attributes('data-color'))).toEqual(['red', 'red', 'blue', 'green'])
  })

  it('updates every instance when defaults change', async () => {
    const vuetify = createVuetify()
    const color = shallowRef('red')

    const wrapper = mount(() => h(VDefaultsProvider, {
      defaults: { global: { size: 'small' }, Probe: { color: color.value } },
    }, () => [h(Probe), h(Probe), h(Probe, { size: 'large' })]), { global: { plugins: [vuetify] } })

    const probes = () => wrapper.findAll('.probe').map(el => [el.attributes('data-color'), el.attributes('data-size')])
    expect(probes()).toEqual([['red', 'small'], ['red', 'small'], ['red', 'large']])

    color.value = 'blue'
    await nextTick()
    expect(probes()).toEqual([['blue', 'small'], ['blue', 'small'], ['blue', 'large']])
  })

  it('keeps updating instances after the first one unmounts', async () => {
    const vuetify = createVuetify()
    const color = shallowRef('red')
    const showFirst = shallowRef(true)

    const wrapper = mount(() => h(VDefaultsProvider, {
      defaults: { Probe: { color: color.value } },
    }, () => [showFirst.value ? h(Probe, { key: 'first' }) : null, h(Probe, { key: 'second' })]), { global: { plugins: [vuetify] } })

    showFirst.value = false
    await nextTick()
    color.value = 'blue'
    await nextTick()

    expect(wrapper.findAll('.probe').map(el => el.attributes('data-color'))).toEqual(['blue'])
  })

  it('applies nested defaults to children of every instance', async () => {
    const vuetify = createVuetify({
      defaults: { Owner: { Probe: { color: 'nested' } } },
    })

    const Owner = defineComponent({
      name: 'Owner',
      setup (props) {
        useDefaults(props, 'Owner')
        return () => h(Probe)
      },
    })

    const wrapper = mount(() => [h(Owner), h(Owner), h(Probe)], { global: { plugins: [vuetify] } })

    expect(wrapper.findAll('.probe').map(el => el.attributes('data-color'))).toEqual(['nested', 'nested', undefined])
  })
})
