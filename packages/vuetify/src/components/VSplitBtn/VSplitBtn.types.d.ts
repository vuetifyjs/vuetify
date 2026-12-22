// Types
import type { VBtnGroup, VBtnGroupProps } from '@/components/VBtnGroup/VBtnGroup.types'
import type { VMenuEmits, VMenuProps } from '@/components/VMenu/VMenu.types'
import type { IconValue } from '@/composables/icons.types'
import type { DefaultKeysOf, VuetifyComponent, WithListeners } from '@/util/defineComponent.types'

export type VSplitBtnSlots = {
  default: never
  menu: never
}

export interface VSplitBtnProps extends Omit<VBtnGroupProps, 'connected' | 'direction'> {
  disabled?: boolean
  icon?: IconValue
  loading?: string | boolean
  menu?: boolean
  menuIcon?: IconValue
  menuLabel?: string
  menuProps?: WithListeners<VMenuProps, VMenuEmits>
  prependIcon?: IconValue
  text?: string | number
}

type VSplitBtnDefaultKeys =
  | Exclude<DefaultKeysOf<typeof VBtnGroup>, 'connected' | 'direction'>
  | 'disabled'
  | 'menu'
  | 'menuIcon'
  | 'menuLabel'

export type VSplitBtnEmits = {
  click: (e: MouseEvent) => true
  'update:menu': (value: boolean) => true
}

export declare const VSplitBtn: VuetifyComponent<
  VSplitBtnProps,
  VSplitBtnDefaultKeys,
  VSplitBtnEmits,
  VSplitBtnSlots
>
export type VSplitBtn = InstanceType<typeof VSplitBtn>

export {}
