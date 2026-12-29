// Types
import type { VConfirmEdit, VConfirmEditProps } from '@/components/VConfirmEdit/VConfirmEdit.types'
import type { VMenuEmits, VMenuProps } from '@/components/VMenu/VMenu.types'
import type { VTextField, VTextFieldProps, VTextFieldSlots } from '@/components/VTextField/VTextField.types'
import type { VTimePicker, VTimePickerEmits, VTimePickerProps } from '@/components/VTimePicker/VTimePicker.types'
import type { DisplayBreakpoint } from '@/composables/display.types'
import type { ForwardRefs } from '@/composables/forwardRefs.types'
import type { Anchor } from '@/util/anchor.types'
import type { DefaultKeysOf, VuetifyComponent, WithListeners } from '@/util/defineComponent.types'

export type VTimeInputActionsSlot = {
  save: () => void
  cancel: () => void
  isPristine: boolean
}

export type VTimeInputSlots = Omit<VTextFieldSlots, 'default'> & {
  actions: VTimeInputActionsSlot
  default: never
}

type OmittedPickerKeys = 'format' | 'disabled' | 'readonly' | 'location' | 'rounded' | 'height' | 'minHeight' | 'maxHeight' | 'period' | 'variant' | 'viewMode'
type PickerProps = Omit<VTimePickerProps, OmittedPickerKeys>
type TextFieldProps = Omit<VTextFieldProps, keyof PickerProps | 'hideSpinButtons'>
type ConfirmEditProps = Omit<VConfirmEditProps, keyof PickerProps | keyof TextFieldProps>

export interface VTimeInputProps extends ConfirmEditProps, TextFieldProps, PickerProps {
  format?: 'ampm' | '24hr'
  location?: Anchor
  menu?: boolean
  menuProps?: WithListeners<VMenuProps, VMenuEmits>
  mobile?: boolean | null
  mobileBreakpoint?: number | DisplayBreakpoint
  openOnFocus?: boolean
  pickerProps?: WithListeners<VTimePickerProps, VTimePickerEmits>
  updateOn?: ('blur' | 'enter')[]
}

type VTimeInputDefaultKeys =
  | Exclude<DefaultKeysOf<typeof VConfirmEdit>, keyof PickerProps | keyof TextFieldProps>
  | Exclude<DefaultKeysOf<typeof VTextField>, keyof PickerProps | 'hideSpinButtons'>
  | Exclude<DefaultKeysOf<typeof VTimePicker>, OmittedPickerKeys>
  | 'hideActions'
  | 'hideTitle'
  | 'location'
  | 'menu'
  | 'mobile'
  | 'openOnFocus'
  | 'prependIcon'
  | 'updateOn'

export type VTimeInputEmits = {
  save: (value: string | null) => true
  cancel: () => true
  'update:focused': (val: boolean) => true
  'update:modelValue': (val: string | null) => true
  'update:menu': (val: boolean) => true
}

export declare const VTimeInput: VuetifyComponent<
  VTimeInputProps,
  VTimeInputDefaultKeys,
  VTimeInputEmits,
  VTimeInputSlots,
  ForwardRefs<{}, [VTextField]>
>
export type VTimeInput = InstanceType<typeof VTimeInput>

export {}
