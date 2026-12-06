// Types
import type { StyleValue } from 'vue'
import type { ColorPickerMode } from '@/components/VColorPicker/VColorPicker.types'
import type { HSV } from '@/util/colorUtils.types'
import type { VuetifyComponent } from '@/util/defineComponent.types'

export interface VColorPickerEditProps {
  class?: any
  color?: HSV | null
  disabled?: boolean
  hideInputLabels?: boolean
  mode?: ColorPickerMode
  modes?: readonly ColorPickerMode[]
  readonly?: boolean
  style?: StyleValue
}

type VColorPickerEditDefaultKeys =
  | 'disabled'
  | 'hideInputLabels'
  | 'mode'
  | 'modes'
  | 'readonly'
  | 'style'

export type VColorPickerEditEmits = {
  'update:color': (color: HSV) => true
  'update:mode': (mode: ColorPickerMode) => true
}

export declare const VColorPickerEdit: VuetifyComponent<
  VColorPickerEditProps,
  VColorPickerEditDefaultKeys,
  VColorPickerEditEmits,
  null
>
export type VColorPickerEdit = InstanceType<typeof VColorPickerEdit>

export {}
