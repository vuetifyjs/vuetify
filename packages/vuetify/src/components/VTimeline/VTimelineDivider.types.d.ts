// Types
import type { StyleValue } from 'vue'
import type { IconValue } from '@/composables/icons.types'
import type { VuetifyComponent } from '@/util/defineComponent.types'

export interface VTimelineDividerProps {
  class?: any
  dotColor?: string
  elevation?: string | number
  fillDot?: boolean
  hideDot?: boolean
  hoverElevation?: string | number
  icon?: IconValue
  iconColor?: string
  lineColor?: string
  rounded?: string | number | boolean
  size?: string | number
  style?: StyleValue
  tile?: boolean
}

type VTimelineDividerDefaultKeys =
  | 'fillDot'
  | 'hideDot'
  | 'rounded'
  | 'size'
  | 'style'
  | 'tile'

export declare const VTimelineDivider: VuetifyComponent<
  VTimelineDividerProps,
  VTimelineDividerDefaultKeys,
  Record<string, any>
>
export type VTimelineDivider = InstanceType<typeof VTimelineDivider>

export {}
