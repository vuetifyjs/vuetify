// Utilities
import { camelize, computed, inject, onBeforeUpdate, provide, ref, shallowRef, toRef, unref } from 'vue'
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

const noDefaults: Record<string, unknown> = Object.freeze(Object.create(null))

function propIsDefined (vnode: VNode, prop: string) {
  return vnode.props && (typeof vnode.props[prop] !== 'undefined' ||
    typeof vnode.props[toKebabCase(prop)] !== 'undefined')
}

function definedPropsChanged (
  previous: VNode['props'],
  next: VNode['props'],
  hasDefault: (key: string) => boolean,
) {
  for (const key in previous) {
    if ((previous[key] === undefined) !== (next?.[key] === undefined) && hasDefault(key)) return true
  }
  for (const key in next) {
    if ((previous?.[key] === undefined) !== (next[key] === undefined) && hasDefault(key)) return true
  }
  return false
}

type ComponentDefaults = {
  component: ComputedRef<Record<string, any> | undefined>
  resolved: ComputedRef<Record<string, unknown>>
  subcomponents: ComputedRef<Record<string, unknown> | undefined>
  provided: ComputedRef<DefaultsInstance>
}

// every instance of a component under the same defaults resolves the same values
const componentDefaultsCache = new WeakMap<Ref<DefaultsInstance>, Map<string, ComponentDefaults>>()

function createComponentDefaults (defaults: Ref<DefaultsInstance>, name: string): ComponentDefaults {
  const component = computed(() => defaults.value?.[name])
  const resolved = computed(() => {
    const global = defaults.value?.global
    if (!global && !component.value) return noDefaults
    const values: Record<string, unknown> = Object.create(null)
    for (const source of [global, component.value]) {
      for (const key in source) {
        if (source[key] !== undefined) values[key] = source[key]
      }
    }
    return values
  })
  const subcomponents = computed(() => {
    const source = component.value
    let subcomponents: Record<string, unknown> | undefined
    for (const key in source) {
      if (key.startsWith(key[0].toUpperCase())) (subcomponents ??= {})[key] = source[key]
    }
    return subcomponents
  })
  const provided = computed(() => {
    return subcomponents.value ? mergeDeep(defaults.value ?? {}, subcomponents.value) : defaults.value
  })

  return { component, resolved, subcomponents, provided }
}

function getComponentDefaults (defaults: Ref<DefaultsInstance>, name: string) {
  let byName = componentDefaultsCache.get(defaults)
  if (!byName) componentDefaultsCache.set(defaults, byName = new Map())
  let componentDefaults = byName.get(name)
  if (!componentDefaults) byName.set(name, componentDefaults = createComponentDefaults(defaults, name))
  return componentDefaults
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

  const {
    component: componentDefaults,
    resolved: resolvedDefaults,
    subcomponents: subcomponentDefaults,
    provided,
  } = getComponentDefaults(defaults, props._as ?? name)

  let renderedProps = vm.vnode.props
  const overridesVersion = shallowRef(0)
  function hasDefault (key: string) {
    return resolvedDefaults.value[camelize(key)] !== undefined
  }
  onBeforeUpdate(() => {
    if (definedPropsChanged(renderedProps, vm.vnode.props, hasDefault)) overridesVersion.value++
    renderedProps = vm.vnode.props // vnode.props isn't reactive
  })

  const _props = new Proxy(props, {
    get (target, prop: string) {
      const propValue = Reflect.get(target, prop)
      if (prop === 'class' || prop === 'style') {
        return [componentDefaults.value?.[prop], propValue].filter(v => v != null)
      }
      const defaultValue = resolvedDefaults.value[prop]
      if (defaultValue === undefined) return propValue
      void overridesVersion.value
      return propIsDefined(vm.vnode, prop) ? propValue : defaultValue
    },
  })

  function provideSubDefaults () {
    const injected = injectSelf(DefaultsSymbol, vm)
    provide(DefaultsSymbol, injected === defaults ? provided : computed(() => {
      return subcomponentDefaults.value ? mergeDeep(
        injected?.value ?? {},
        subcomponentDefaults.value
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
