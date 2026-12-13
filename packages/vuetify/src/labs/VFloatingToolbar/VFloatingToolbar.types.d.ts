// Types
import type { StyleValue } from 'vue'
import type { Anchor } from '@/util/anchor.types'
import type { VuetifyComponent } from '@/util/defineComponent.types'
import type { JSXComponent } from '@/util/shared.types'

export type VFloatingToolbarSlots = {
  default: never
  prepend: never
  append: never
}

export interface VFloatingToolbarProps {
  border?: string | number | boolean
  class?: any
  collapsed?: boolean
  color?: string
  direction?: 'horizontal' | 'vertical'
  elevation?: string | number
  hoverElevation?: string | number
  location?: Anchor | null
  position?: 'static' | 'relative' | 'fixed' | 'absolute' | 'sticky'
  rounded?: string | number | boolean
  style?: StyleValue
  tag?: string | JSXComponent
  theme?: string
  tile?: boolean
}

type VFloatingToolbarDefaultKeys =
  | 'collapsed'
  | 'direction'
  | 'rounded'
  | 'style'
  | 'tag'
  | 'tile'

export declare const VFloatingToolbar: VuetifyComponent<
  VFloatingToolbarProps,
  VFloatingToolbarDefaultKeys,
  Record<string, any>,
  VFloatingToolbarSlots
>
export type VFloatingToolbar = InstanceType<typeof VFloatingToolbar>

export {}
