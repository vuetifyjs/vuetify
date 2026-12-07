// Types
import type { StyleValue } from 'vue'
import type { HSV } from '@/util/colorUtils.types'
import type { VuetifyComponent } from '@/util/defineComponent.types'

export interface VColorPickerCanvasProps {
  class?: any
  color?: HSV | null
  disabled?: boolean
  dotSize?: string | number
  height?: string | number
  readonly?: boolean
  style?: StyleValue
  width?: string | number
}

type VColorPickerCanvasDefaultKeys =
  | 'disabled'
  | 'dotSize'
  | 'height'
  | 'readonly'
  | 'style'
  | 'width'

export type VColorPickerCanvasEmits = {
  'update:color': (color: HSV) => true
  'update:position': (hue: any) => true
}

export declare const VColorPickerCanvas: VuetifyComponent<
  VColorPickerCanvasProps,
  VColorPickerCanvasDefaultKeys,
  VColorPickerCanvasEmits,
  null
>
export type VColorPickerCanvas = InstanceType<typeof VColorPickerCanvas>

export {}
