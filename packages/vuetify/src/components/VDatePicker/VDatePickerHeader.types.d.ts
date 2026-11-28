// Types
import type { IconValue } from '@/composables/icons.types'
import type { VuetifyComponent } from '@/util/defineComponent.types'

export type VDatePickerHeaderSlots = {
  prepend: never
  default: never
  append: never
}

export interface VDatePickerHeaderProps {
  appendIcon?: IconValue
  color?: string
  header?: string
  onClick?: ((args_0: MouseEvent) => void)
  onClickOnce?: ((args_0: MouseEvent) => void)
  transition?: string
}

type VDatePickerHeaderDefaultKeys = never

export type VDatePickerHeaderEmits = {
  click: () => true
  'click:append': () => true
}

export declare const VDatePickerHeader: VuetifyComponent<
  VDatePickerHeaderProps,
  VDatePickerHeaderDefaultKeys,
  VDatePickerHeaderEmits,
  VDatePickerHeaderSlots
>
export type VDatePickerHeader = InstanceType<typeof VDatePickerHeader>

export {}
