// Types
import type { InternalListItem, VListChildrenSlots } from '@/components/VList/VList.types'
import type { GenericProps, VuetifyComponent } from '@/util/defineComponent.types'

export interface VListChildrenProps {
  items?: readonly InternalListItem[]
  returnObject?: boolean
}

type VListChildrenDefaultKeys =
  | 'returnObject'

export declare const VListChildren: VuetifyComponent<
  VListChildrenProps,
  VListChildrenDefaultKeys,
  Record<string, any>,
  new <T extends InternalListItem>(
    props: {
      items?: readonly T[]
      returnObject?: boolean
    },
    slots: VListChildrenSlots<T>
  ) => GenericProps<typeof props, typeof slots>
>
export type VListChildren = InstanceType<typeof VListChildren>

export {}
