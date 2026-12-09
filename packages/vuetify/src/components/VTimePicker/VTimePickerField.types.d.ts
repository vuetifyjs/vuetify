// Types
import type { VTextField } from '@/components/VTextField/VTextField.types'
import type { ForwardRefs } from '@/composables/forwardRefs.types'
import type { VuetifyComponent } from '@/util/defineComponent.types'

export interface VTimePickerFieldProps {
  active?: boolean
  color?: string
  disabled?: boolean
  error?: string
  label?: string
  modelValue?: string | number | null
  readonly?: boolean
  showHint?: boolean
}

type VTimePickerFieldDefaultKeys =
  | 'active'
  | 'disabled'
  | 'readonly'
  | 'showHint'

export type VTimePickerFieldEmits = {
  'update:modelValue': (v: string | null) => true
}

export declare const VTimePickerField: VuetifyComponent<
  VTimePickerFieldProps,
  VTimePickerFieldDefaultKeys,
  VTimePickerFieldEmits,
  { default: never },
  ForwardRefs<{}, [VTextField]>
>
export type VTimePickerField = InstanceType<typeof VTimePickerField>

export {}
