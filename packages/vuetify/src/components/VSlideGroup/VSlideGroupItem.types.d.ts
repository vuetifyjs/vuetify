// Types
import type { UnwrapRef } from 'vue'
import type { GroupItemProvide } from '@/composables/group.types'
import type { VuetifyComponent } from '@/util/defineComponent.types'

export type VSlideGroupItemSlots = {
  default: {
    isSelected: UnwrapRef<GroupItemProvide['isSelected']>
    select: GroupItemProvide['select']
    toggle: GroupItemProvide['toggle']
    selectedClass: UnwrapRef<GroupItemProvide['selectedClass']>
  }
}

export interface VSlideGroupItemProps {
  disabled?: boolean
  selectedClass?: string
  value?: any
}

type VSlideGroupItemDefaultKeys =
  | 'disabled'

export type VSlideGroupItemEmits = {
  'group:selected': (val: { value: boolean }) => true
}

export declare const VSlideGroupItem: VuetifyComponent<
  VSlideGroupItemProps,
  VSlideGroupItemDefaultKeys,
  VSlideGroupItemEmits,
  VSlideGroupItemSlots
>
export type VSlideGroupItem = InstanceType<typeof VSlideGroupItem>

export {}
