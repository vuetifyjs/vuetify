// Types
import type { VuetifyComponent } from '@/util/defineComponent.types'

export type VPullToRefreshSlots = {
  default: never
  pullDownPanel: {
    canRefresh: boolean
    goingUp: boolean
    refreshing: boolean
  }
}

export interface VPullToRefreshProps {
  disabled?: boolean
  pullDownThreshold?: number
}

type VPullToRefreshDefaultKeys =
  | 'disabled'
  | 'pullDownThreshold'

export type VPullToRefreshEmits = {
  load: (options: { done: () => void }) => true
}

export declare const VPullToRefresh: VuetifyComponent<
  VPullToRefreshProps,
  VPullToRefreshDefaultKeys,
  VPullToRefreshEmits,
  VPullToRefreshSlots
>
export type VPullToRefresh = InstanceType<typeof VPullToRefresh>

export {}
