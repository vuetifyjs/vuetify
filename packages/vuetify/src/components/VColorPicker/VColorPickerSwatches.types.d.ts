// Types
import type { DeepReadonly, StyleValue } from 'vue'
import type { Color, HSV } from '@/util/colorUtils.types'
import type { VuetifyComponent } from '@/util/defineComponent.types'

export interface VColorPickerSwatchesProps {
  class?: any
  color?: HSV | null
  disabled?: boolean
  maxHeight?: string | number
  readonly?: boolean
  style?: StyleValue
  swatches?: DeepReadonly<Color[][]>
}

type VColorPickerSwatchesDefaultKeys =
  | 'disabled'
  | 'readonly'
  | 'style'
  | 'swatches'

export type VColorPickerSwatchesEmits = {
  'update:color': (color: HSV) => true
}

export declare const VColorPickerSwatches: VuetifyComponent<
  VColorPickerSwatchesProps,
  VColorPickerSwatchesDefaultKeys,
  VColorPickerSwatchesEmits,
  null
>
export type VColorPickerSwatches = InstanceType<typeof VColorPickerSwatches>

export {}
