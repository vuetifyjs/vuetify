// Utilities
import { computed, toRef, toValue, useId } from 'vue'
import { propsFactory } from '@/util'

// Types
import type { MaybeRefOrGetter } from 'vue'

// Types
export interface MenuActivatorProps {
  closeText: string
  openText: string
}

// Composables
export const makeMenuActivatorProps = propsFactory({
  closeText: {
    type: String,
    default: '$vuetify.close',
  },
  openText: {
    type: String,
    default: '$vuetify.open',
  },
}, 'autocomplete')

export function useMenuActivator (isOpen: MaybeRefOrGetter<boolean>) {
  const uid = useId()
  const menuId = computed(() => `menu-${uid}`)

  const ariaExpanded = toRef(() => toValue(isOpen))
  const ariaControls = toRef(() => menuId.value)

  // the field only owns the teleported menu for mobile swipe order; combobox ARIA belongs on the input alone
  const fieldActivatorProps = toRef(() => ({
    'aria-owns': toValue(isOpen) ? menuId.value : null,
    'aria-haspopup': null,
    'aria-expanded': null,
    'aria-controls': null,
  }))

  return {
    menuId,
    ariaExpanded,
    ariaControls,
    fieldActivatorProps,
  }
}
