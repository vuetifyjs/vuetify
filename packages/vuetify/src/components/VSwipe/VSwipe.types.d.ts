// Types
import type { StyleValue } from 'vue'
import type { IconValue } from '@/composables/icons.types'
import type { VuetifyComponent } from '@/util/defineComponent.types'

export type Side = 'start' | 'end'

export type VSwipeActionSlot = {
  armed: boolean
  offset: number
}

export type VSwipeSlots = {
  default: never
  start: VSwipeActionSlot
  end: VSwipeActionSlot
}

export interface VSwipeProps {
  class?: any
  disabled?: boolean
  dismiss?: boolean
  endColor?: string
  endIcon?: IconValue
  modelValue?: Side | null
  reveal?: number
  rounded?: string | number | boolean
  startColor?: string
  startIcon?: IconValue
  style?: StyleValue
  threshold?: number
  tile?: boolean
  triggerDelay?: number
}

type VSwipeDefaultKeys =
  | 'disabled'
  | 'dismiss'
  | 'rounded'
  | 'style'
  | 'threshold'
  | 'tile'
  | 'triggerDelay'

export type VSwipeEmits = {
  'update:modelValue': (side: Side | null) => true
  swipe: (side: Side) => true
  'swipe:start': () => true
  'swipe:end': () => true
}

export type VSwipeExposed = {
  reset: () => void
  swipe: (side: Side) => Promise<void>
}

export declare const VSwipe: VuetifyComponent<
  VSwipeProps,
  VSwipeDefaultKeys,
  VSwipeEmits,
  VSwipeSlots,
  VSwipeExposed
>
export type VSwipe = InstanceType<typeof VSwipe>

export {}
