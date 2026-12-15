// Utilities
import { computed, inject, onBeforeUpdate, provide, ref, shallowRef, toRaw, toRef, triggerRef, unref, watchEffect } from 'vue'
import { isString } from '@/util'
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

function propIsDefined (vnode: VNode, prop: string) {
  return !!vnode.props && (typeof vnode.props[prop] !== 'undefined' ||
    typeof vnode.props[toKebabCase(prop)] !== 'undefined')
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
  const defaultKeys = computed(() => {
    const component = componentDefaults.value
    const global = defaults.value?.global
    if (!component && !global) return undefined
    return new Set([...Object.keys(component ?? {}), ...Object.keys(global ?? {})])
  })

  const overrides = new Map<string, ComputedRef<boolean>>()
  const update = shallowRef<void>()
  const vnode = computed(() => {
    // A watcher on any declared prop can read a cached default before onBeforeUpdate.
    for (const key in toRaw(vm.props)) void vm.props[key]
    void update.value
    return vm.vnode
  })

  onBeforeUpdate(() => {
    // Adding or removing an override can leave every resolved prop unchanged.
    if (overrides.size && vnode.value !== vm.vnode) triggerRef(update)
  })

  const _props = new Proxy(props, {
    get (target, prop: string) {
      const propValue = Reflect.get(target, prop)
      if (prop === 'class' || prop === 'style') {
        return [componentDefaults.value?.[prop], propValue].filter(v => v != null)
      }

      if (!defaultKeys.value?.has(prop)) return propValue

      let override = overrides.get(prop)
      // When Vue resolves a declared prop to undefined, any override already changes its value.
      if (!override && (vm.props[prop] !== undefined || !(prop in vm.props))) {
        override = computed(() => propIsDefined(vnode.value, prop))
        overrides.set(prop, override)
      }
      if (override?.value) return propValue

      const _componentDefault = componentDefaults.value?.[prop]
      if (_componentDefault !== undefined) return _componentDefault
      const _globalDefault = defaults.value?.global?.[prop]
      if (_globalDefault !== undefined) return _globalDefault
      return propValue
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
