// Composables
import { useToggleScope } from '@/composables/toggleScope'

// Utilities
import { computed, ref, toRaw, watch } from 'vue'
import { getCurrentInstance, isUndefined, toKebabCase } from '@/util'

// Types
import type { Ref } from 'vue'
import type { EventProp } from '@/util'

type InnerVal<T> = T extends any[] ? Readonly<T> : T

const ExternalValue = Symbol('External value')

// V8 can keep an accessor in shape metadata after its component unmounts.
function getExternalValue (this: { [ExternalValue]: () => unknown }) {
  return this[ExternalValue]()
}

// Composables
export function useProxiedModel<
  Props extends object & { [key in Prop as `onUpdate:${Prop}`]: EventProp | undefined },
  Prop extends Extract<keyof Props, string>,
  Inner = Props[Prop],
> (
  props: Props,
  prop: Prop,
  defaultValue?: Props[Prop],
  transformIn: (value?: Props[Prop]) => Inner = (v: any) => v,
  transformOut: (value: Inner) => Props[Prop] = (v: any) => v,
) {
  const vm = getCurrentInstance('useProxiedModel')
  const internal = ref(!isUndefined(props[prop]) ? props[prop] : defaultValue) as Ref<Props[Prop]>
  const kebabProp = toKebabCase(prop)
  const checkKebab = kebabProp !== prop
  function hasProp (key: string) {
    return Object.hasOwn(vm.vnode.props ?? {}, key)
  }

  const isControlled = checkKebab
    ? computed(() => {
      void props[prop]
      return (
        (hasProp(prop) || hasProp(kebabProp)) &&
        (hasProp(`onUpdate:${prop}`) || hasProp(`onUpdate:${kebabProp}`))
      )
    })
    : computed(() => {
      void props[prop]
      return hasProp(prop) && hasProp(`onUpdate:${prop}`)
    })

  useToggleScope(() => !isControlled.value, () => {
    watch(() => props[prop], val => {
      internal.value = val
    })
  })

  const model = computed({
    get (): any {
      const externalValue = props[prop]
      return transformIn(isControlled.value ? externalValue : internal.value)
    },
    set (internalValue) {
      const newValue = transformOut(internalValue)
      const value = toRaw(isControlled.value ? props[prop] : internal.value)
      if (value === newValue || transformIn(value) === internalValue) {
        return
      }
      internal.value = newValue
      vm?.emit(`update:${prop}`, newValue)
    },
  }) as any as Ref<InnerVal<Inner>> & { readonly externalValue: Props[Prop] }

  Object.defineProperties(model, {
    [ExternalValue]: { value: () => isControlled.value ? props[prop] : internal.value },
    externalValue: { get: getExternalValue },
  })

  return model
}
