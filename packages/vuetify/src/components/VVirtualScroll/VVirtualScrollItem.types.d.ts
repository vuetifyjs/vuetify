// Types
import type { StyleValue } from 'vue'
import type { GenericProps, VuetifyComponent } from '@/util/defineComponent.types'
import type { TemplateRef } from '@/util/shared.types'

export interface VVirtualScrollItemProps {
  class?: any
  renderless?: boolean
  style?: StyleValue
}

type VVirtualScrollItemDefaultKeys =
  | 'renderless'
  | 'style'

export type VVirtualScrollItemEmits = {
  'update:height': (height: number) => true
}

export declare const VVirtualScrollItem: VuetifyComponent<
  VVirtualScrollItemProps,
  VVirtualScrollItemDefaultKeys,
  VVirtualScrollItemEmits,
  new <Renderless extends boolean = false>(
    props: {
      renderless?: Renderless
    },
    slots: {
      default: Renderless extends true ? {
        itemRef: TemplateRef
      } : never
    }
  ) => GenericProps<typeof props, typeof slots>
>
export type VVirtualScrollItem = InstanceType<typeof VVirtualScrollItem>

export {}
