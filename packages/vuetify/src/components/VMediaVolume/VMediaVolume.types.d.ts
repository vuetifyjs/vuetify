// Types
import type { StyleValue } from 'vue'
import type { VMenuProps } from '@/components/VMenu/VMenu.types'
import type { VSliderProps } from '@/components/VSlider/VSlider.types'
import type { VuetifyComponent } from '@/util/defineComponent.types'

export type VMediaVolumeOptions = Pick<VMediaVolumeProps,
  'direction' | 'inline' | 'sliderProps' | 'menuProps'
>

export type VMediaVolumeSlider = 'visible' | 'hover' | 'hidden'

export interface VMediaVolumeProps {
  class?: any
  direction?: 'horizontal' | 'vertical'
  disabled?: boolean
  inline?: boolean | 'left' | 'right'
  label?: string
  menuProps?: Pick<VMenuProps, 'location' | 'offset' | 'openOnHover' | 'openDelay' | 'closeDelay' | 'contentClass' | 'zIndex' >
  modelValue?: number
  muted?: boolean
  onClick?: ((args_0: MouseEvent | KeyboardEvent) => void)
  slider?: VMediaVolumeSlider
  sliderProps?: Pick<VSliderProps, 'color' | 'disabled' | 'step' | 'thumbSize' | 'trackSize' | 'trackColor' | 'maxWidth' | 'width' >
  style?: StyleValue
}

type VMediaVolumeDefaultKeys =
  | 'direction'
  | 'disabled'
  | 'modelValue'
  | 'muted'
  | 'slider'
  | 'style'

export type VMediaVolumeEmits = {
  'update:modelValue': (value: number) => true
  'update:muted': (value: boolean) => true
}

export declare const VMediaVolume: VuetifyComponent<
  VMediaVolumeProps,
  VMediaVolumeDefaultKeys,
  VMediaVolumeEmits,
  { default: never },
  { toggleMuted: () => void }
>
export type VMediaVolume = InstanceType<typeof VMediaVolume>

export {}
