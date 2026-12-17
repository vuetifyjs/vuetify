// Types
import type { StyleValue } from 'vue'
import type { VTextField, VTextFieldSlots } from '@/components/VTextField/VTextField.types'
import type { Density } from '@/composables/density.types'
import type { ForwardRefs } from '@/composables/forwardRefs.types'
import type { IconValue } from '@/composables/icons.types'
import type { ValidateOn, ValidationResult } from '@/composables/validation.types'
import type { VuetifyComponent } from '@/util/defineComponent.types'

export interface PasswordStrengthLevel {
  text?: string
  color?: string
}

export type PasswordScorer = (value: string) => number

export type VPasswordInputSlots = VTextFieldSlots & {
  'strength-meter': {
    value: string | null | undefined
    score: number
    index: number
    level: PasswordStrengthLevel | undefined
  }
}

export interface VPasswordInputProps {
  active?: boolean
  appendIcon?: IconValue
  appendInnerIcon?: IconValue
  autocomplete?: string
  autofocus?: boolean
  baseColor?: string
  bgColor?: string
  centerAffix?: boolean
  class?: any
  clearable?: boolean
  clearIcon?: IconValue
  color?: string
  counter?: string | number | boolean | null
  counterValue?: number | ((value: any) => number)
  density?: Density
  detailsActive?: boolean
  dirty?: boolean
  disabled?: boolean
  error?: boolean
  errorMessages?: string | readonly string[] | null
  flat?: boolean
  focused?: boolean
  glow?: boolean
  hideDetails?: boolean | 'auto'
  hideToggle?: boolean
  hint?: string
  iconColor?: string | boolean
  id?: string
  indentDetails?: boolean
  label?: string
  labelVariant?: 'auto' | 'inline' | 'fixed' | 'adjacent'
  loading?: string | boolean
  masked?: boolean
  maskedIcon?: IconValue
  maxErrors?: string | number
  maxWidth?: string | number
  messages?: string | readonly string[]
  minWidth?: string | number
  modelModifiers?: Record<string, boolean>
  modelValue?: any
  name?: string
  'onClick:append'?: ((args_0: MouseEvent) => void)
  'onClick:appendInner'?: ((args_0: MouseEvent) => void)
  'onClick:clear'?: ((args_0: MouseEvent) => void)
  'onClick:prepend'?: ((args_0: MouseEvent) => void)
  'onClick:prependInner'?: ((args_0: MouseEvent) => void)
  'onUpdate:focused'?: ((args_0: boolean) => void)
  persistentClear?: boolean
  persistentCounter?: boolean
  persistentHint?: boolean
  persistentPlaceholder?: boolean
  placeholder?: string
  prefix?: string
  prependIcon?: IconValue
  prependInnerIcon?: IconValue
  readonly?: boolean | null
  reverse?: boolean
  role?: string
  rounded?: string | number | boolean
  rules?: readonly (string | boolean | PromiseLike<ValidationResult> | ((value: any) => ValidationResult) | ((value: any) => PromiseLike<ValidationResult>) | [string, any, (string | undefined)?])[]
  singleLine?: boolean
  strengthMeter?: boolean | PasswordScorer
  strengthLevels?: readonly PasswordStrengthLevel[]
  style?: StyleValue
  suffix?: string
  theme?: string
  tile?: boolean
  unmaskedIcon?: IconValue
  validateOn?: ValidateOn
  validationValue?: any
  variant?: 'outlined' | 'plain' | 'underlined' | 'filled' | 'solo' | 'solo-inverted' | 'solo-filled'
  width?: string | number
}

type VPasswordInputDefaultKeys =
  | 'active'
  | 'autofocus'
  | 'centerAffix'
  | 'clearable'
  | 'clearIcon'
  | 'counter'
  | 'density'
  | 'detailsActive'
  | 'dirty'
  | 'disabled'
  | 'error'
  | 'errorMessages'
  | 'flat'
  | 'focused'
  | 'glow'
  | 'hideToggle'
  | 'indentDetails'
  | 'labelVariant'
  | 'masked'
  | 'maskedIcon'
  | 'maxErrors'
  | 'messages'
  | 'persistentClear'
  | 'persistentCounter'
  | 'persistentHint'
  | 'persistentPlaceholder'
  | 'readonly'
  | 'reverse'
  | 'rounded'
  | 'rules'
  | 'singleLine'
  | 'strengthLevels'
  | 'style'
  | 'tile'
  | 'unmaskedIcon'
  | 'variant'

export type VPasswordInputEmits = {
  'update:masked': (value: boolean) => true
  'update:modelValue': (value: string) => true
}

export declare const VPasswordInput: VuetifyComponent<
  VPasswordInputProps,
  VPasswordInputDefaultKeys,
  VPasswordInputEmits,
  VPasswordInputSlots,
  ForwardRefs<{}, [VTextField]>
>
export type VPasswordInput = InstanceType<typeof VPasswordInput>

export {}
