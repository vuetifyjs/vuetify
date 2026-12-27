// Types
import type { StyleValue } from 'vue'
import type { VuetifyComponent } from '@/util/defineComponent.types'

export type VFabMenuSlots = {
  default: never
}

export interface VFabMenuProps {
  class?: any
  color?: string
  modelValue?: boolean
  style?: StyleValue
}

type VFabMenuDefaultKeys =
  | 'modelValue'
  | 'style'

export type VFabMenuEmits = {
  'update:modelValue': (value: boolean) => true
}

export declare const VFabMenu: VuetifyComponent<
  VFabMenuProps,
  VFabMenuDefaultKeys,
  VFabMenuEmits,
  VFabMenuSlots
>
export type VFabMenu = InstanceType<typeof VFabMenu>

export {}
