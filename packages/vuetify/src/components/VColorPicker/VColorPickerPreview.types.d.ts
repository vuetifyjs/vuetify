// Types
import type { StyleValue } from 'vue'
import type { IconValue } from '@/composables/icons.types'
import type { HSV } from '@/util/colorUtils.types'
import type { VuetifyComponent } from '@/util/defineComponent.types'

export interface VColorPickerPreviewProps {
  class?: any
  color?: HSV | null
  disabled?: boolean
  eyeDropperIcon?: IconValue
  hideAlpha?: boolean
  hideEyeDropper?: boolean
  readonly?: boolean
  style?: StyleValue
}

type VColorPickerPreviewDefaultKeys =
  | 'disabled'
  | 'eyeDropperIcon'
  | 'hideAlpha'
  | 'hideEyeDropper'
  | 'readonly'
  | 'style'

export type VColorPickerPreviewEmits = {
  'update:color': (color: HSV) => true
}

export declare const VColorPickerPreview: VuetifyComponent<
  VColorPickerPreviewProps,
  VColorPickerPreviewDefaultKeys,
  VColorPickerPreviewEmits,
  null
>
export type VColorPickerPreview = InstanceType<typeof VColorPickerPreview>

export {}
