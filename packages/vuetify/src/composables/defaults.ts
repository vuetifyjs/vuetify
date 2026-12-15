// Utilities
import { computed, inject, onBeforeUpdate, provide, ref, shallowRef, toRaw, toRef, unref, watchEffect } from 'vue'
import { isString, wrapInArray } from '@/util'
import { getCurrentInstance } from '@/util/getCurrentInstance'
import { mergeDeep, toKebabCase } from '@/util/helpers'
import { injectSelf } from '@/util/injectSelf'

// Types
import type { ComputedRef, InjectionKey, Ref, VNode } from 'vue'
import type { DefaultsInstance, DefaultsOptions } from './defaults.types'
import type { MaybeRef } from '@/util'

export type { DefaultsInstance, DefaultsOptions }

export const DefaultsSymbol: InjectionKey<Ref<DefaultsInstance>> = Symbol.for('vuetify:defaults')
export const RootDefaultsSymbol: InjectionKey<Ref<DefaultsInstance>> = Symbol.for('vuetify:defaults:root')

export function createDefaults (options?: DefaultsInstance): Ref<DefaultsInstance> {
  return ref(options)
}

export function injectDefaults () {
  const defaults = inject(DefaultsSymbol)

  if (!defaults) throw new Error('[Vuetify] Could not find defaults instance')

  return defaults
}

export function provideDefaults (
  defaults?: MaybeRef<DefaultsInstance | undefined>,
  options?: {
    disabled?: MaybeRef<boolean | undefined>
    reset?: MaybeRef<number | string | undefined>
    root?: MaybeRef<boolean | string | undefined>
    scoped?: MaybeRef<boolean | undefined>
  }
) {
  const injectedDefaults = injectDefaults()
  const injectedRoot = inject(RootDefaultsSymbol, null)
  const providedDefaults = ref(defaults)

  const newDefaults = computed(() => {
    const disabled = unref(options?.disabled)

    if (disabled) return injectedDefaults.value

    const scoped = unref(options?.scoped)
    const reset = unref(options?.reset)
    const root = unref(options?.root)

    if (!providedDefaults.value && !(scoped || reset || root)) return injectedDefaults.value

    let properties = mergeDeep(providedDefaults.value, { prev: injectedDefaults.value })

    if (scoped) return properties

    if (reset || root) {
      const len = Number(reset || Infinity)

      const rootDefaults = isString(root) ? properties.prev?.[root] : undefined

      if (root && injectedRoot?.value) {
        properties = injectedRoot.value
      }

      for (let i = 0; i <= len; i++) {
        if (!properties || !('prev' in properties)) {
          break
        }

        properties = properties.prev
      }

      if (properties && rootDefaults) {
        properties = mergeDeep(mergeDeep(properties, { prev: properties }), rootDefaults)
      }

      return properties
    }

    return properties.prev
      ? mergeDeep(properties.prev, properties, undefined, (_, v) => v !== undefined)
      : properties
  }) as ComputedRef<DefaultsInstance>

  provide(DefaultsSymbol, newDefaults)

  return newDefaults
}

export function injectComponentDefaults<T = Record<string, unknown>> (name: string) {
  const vm = getCurrentInstance('injectComponentDefaults')

  return toRef(() => injectSelf(DefaultsSymbol, vm)?.value?.[name] as Partial<T> | undefined)
}

export function injectNestedDefaults<T = Record<string, unknown>> (name: string) {
  const vm = getCurrentInstance('injectNestedDefaults')
  const defaults = injectDefaults()
  const self = (vm.props._as ?? vm.type.name) as string

  return toRef(() => defaults.value?.[self]?.[name] as Partial<T> | undefined)
}

function getRawProp (props: VNode['props'], prop: string) {
  const value = props?.[prop]
  return value !== undefined ? value : props?.[toKebabCase(prop)]
}

function hasDefault (defaults: Record<string, unknown> | undefined, prop: string) {
  // Check declared keys without invoking getters, then handle values exposed only by a proxy.
  return defaults && (prop in defaults || defaults[prop] !== undefined)
}

export function internalUseDefaults (
  props: Record<string, any> = {},
  name?: string,
  defaults = injectDefaults()
) {
  const vm = getCurrentInstance('useDefaults')

  name = name ?? vm.type.name ?? vm.type.__name
  if (!name) {
    throw new Error('[Vuetify] Could not determine component name')
  }

  const componentDefaults = computed(() => defaults.value?.[props._as ?? name])
  const globalDefaults = computed(() => defaults.value?.global)
  const overrides: Record<string, ComputedRef<boolean>> = Object.create(null)

  const propsOnRender = shallowRef(vm.vnode.props)
  const propsOnChange = computed(() => {
    // Watchers on other props can read computed defaults before onBeforeUpdate.
    for (const key in toRaw(vm.props)) void vm.props[key]
    return vm.vnode.props
  })

  onBeforeUpdate(() => {
    // Adding or removing an override can leave all resolved props unchanged.
    propsOnRender.value = vm.vnode.props
  })

  const _props = new Proxy(props, {
    get (target, prop) {
      const propValue = Reflect.get(target, prop)
      if (prop === 'class' || prop === 'style') {
        return [componentDefaults.value?.[prop], propValue].filter(v => v != null)
      }

      const component = componentDefaults.value
      const global = globalDefaults.value
      if (!isString(prop) || (!component && !global)) return propValue

      // A watcher can read the new vnode before the cached override is invalidated.
      let value = propValue
      if (getRawProp(vm.vnode.props, prop) !== undefined) {
        if (!hasDefault(component, prop) && !hasDefault(global, prop)) return propValue
      } else {
        const local = component?.[prop]
        value = local !== undefined ? local : global?.[prop]
        if (value === undefined || Object.is(value, propValue)) return propValue
      }

      // Vue already tracks overrides of declared props that resolve to undefined.
      if (vm.props[prop] !== undefined || !(prop in vm.props)) {
        overrides[prop] ??= computed(() => {
          void propsOnChange.value
          const rendered = propsOnRender.value
          const raw = getRawProp(vm.vnode.props, prop)
          if (raw === undefined) return false
          if (getRawProp(rendered, prop) !== undefined || !(prop in vm.props)) return true

          // Vue assigns props one at a time. Don't notify sync watchers until this one is resolved.
          const resolved = vm.props[prop]
          if (Object.is(raw, resolved)) return true
          if (resolved !== true || (raw !== '' && raw !== toKebabCase(prop))) return false

          // Vue casts shorthand attributes to true only when Boolean precedes String.
          const option = vm.type.props?.[prop]
          return wrapInArray(option?.type ?? option).find(type => type === Boolean || type === String) === Boolean
        })
        void overrides[prop].value
      }

      return value
    },
  })

  const _subcomponentDefaults = shallowRef()
  watchEffect(() => {
    if (componentDefaults.value) {
      const subComponents = Object.entries(componentDefaults.value)
        .filter(([key]) => key.startsWith(key[0].toUpperCase()))
      _subcomponentDefaults.value = subComponents.length ? Object.fromEntries(subComponents) : undefined
    } else {
      _subcomponentDefaults.value = undefined
    }
  })

  function provideSubDefaults () {
    const injected = injectSelf(DefaultsSymbol, vm)
    provide(DefaultsSymbol, computed(() => {
      return _subcomponentDefaults.value ? mergeDeep(
        injected?.value ?? {},
        _subcomponentDefaults.value
      ) : injected?.value
    }))
  }

  return { props: _props, provideSubDefaults }
}

export function useDefaults<T extends Record<string, any>> (props: T, name?: string): T
export function useDefaults (props?: undefined, name?: string): Record<string, any>
export function useDefaults (
  props: Record<string, any> = {},
  name?: string,
) {
  const { props: _props, provideSubDefaults } = internalUseDefaults(props, name)
  provideSubDefaults()
  return _props
}
