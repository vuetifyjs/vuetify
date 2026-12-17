// Types
import type { ComputedRef, Ref, StyleValue } from 'vue'
import type { IconValue } from '@/composables/icons.types'
import type { LoaderSlotProps } from '@/composables/loader.types'
import type { GenericProps, VuetifyComponent } from '@/util/defineComponent.types'
import type { ClassValue } from '@/util/shared.types'

export type VFieldLabelVariant = 'auto' | 'inline' | 'fixed' | 'adjacent'

export type VFieldVariant = 'underlined' | 'outlined' | 'filled' | 'solo' | 'solo-inverted' | 'solo-filled' | 'plain'

export interface VFieldBaseProps {
  active?: boolean
  appendInnerIcon?: IconValue
  baseColor?: string
  bgColor?: string
  centerAffix?: boolean
  class?: ClassValue
  clearable?: boolean
  clearIcon?: IconValue
  color?: string
  dirty?: boolean
  disabled?: boolean
  error?: boolean
  flat?: boolean
  glow?: boolean
  iconColor?: string | boolean
  label?: string
  labelVariant?: VFieldLabelVariant
  loading?: string | boolean
  'onClick:appendInner'?: (event: MouseEvent) => void
  'onClick:clear'?: (event: MouseEvent) => void
  'onClick:prependInner'?: (event: MouseEvent) => void
  persistentClear?: boolean
  prependInnerIcon?: IconValue
  reverse?: boolean
  rounded?: string | number | boolean
  /** @deprecated use labelVariant="inline" instead */
  singleLine?: boolean
  style?: StyleValue
  theme?: string
  tile?: boolean
  variant?: VFieldVariant
}

type VFieldBaseDefaultKeys =
  | 'active'
  | 'centerAffix'
  | 'clearable'
  | 'clearIcon'
  | 'dirty'
  | 'disabled'
  | 'error'
  | 'flat'
  | 'glow'
  | 'labelVariant'
  | 'persistentClear'
  | 'reverse'
  | 'rounded'
  | 'singleLine'
  | 'style'
  | 'tile'
  | 'variant'

export interface VFieldProps<T = any> extends VFieldBaseProps {
  details?: boolean
  focused?: boolean
  id?: string
  labelId?: string
  modelValue?: T
  'onUpdate:focused'?: (value: boolean) => void
}

type VFieldDefaultKeys =
  | VFieldBaseDefaultKeys
  | 'details'
  | 'focused'

export interface DefaultInputSlot {
  isActive: Ref<boolean>
  isFocused: Ref<boolean>
  iconColor: ComputedRef<string | undefined>
  controlRef: Ref<HTMLElement | undefined>
  focus: () => void
  blur: () => void
}

export interface VFieldSlot extends DefaultInputSlot {
  props: Record<string, unknown> & {
    class?: ClassValue
  }
}

export type VFieldSlots = {
  clear: DefaultInputSlot & { props: Record<string, any> }
  'prepend-inner': DefaultInputSlot
  'append-inner': DefaultInputSlot
  label: DefaultInputSlot & { label: string | undefined, props: Record<string, any> }
  'label-append': DefaultInputSlot
  loader: LoaderSlotProps
  default: VFieldSlot
}

export type VFieldExposed = {
  controlRef: Ref<HTMLElement | undefined, HTMLElement | undefined>
  fieldIconColor: ComputedRef<string | undefined>
}

export type VFieldEmits = {
  'update:focused': (focused: boolean) => true
  'update:modelValue': (value: any) => true
}

export declare const VField: VuetifyComponent<
  VFieldProps,
  VFieldDefaultKeys,
  VFieldEmits,
  new <T>(
    props: {
      modelValue?: T
      'onUpdate:modelValue'?: (value: T) => void
    },
    slots: VFieldSlots
  ) => GenericProps<typeof props, typeof slots>,
  VFieldExposed
>
export type VField = InstanceType<typeof VField>

export {}
