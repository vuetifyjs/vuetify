// Styles
import './VFabMenu.sass'

// Components
import { VFabSymbol } from '@/components/VFab/VFab'

// Composables
import { createFabMenu } from './fabMenu'
import { makeComponentProps } from '@/composables/component'
import { provideDefaults } from '@/composables/defaults'
import { useProxiedModel } from '@/composables/proxiedModel'

// Utilities
import { inject, provide, shallowRef, Teleport, toRef, toValue, useId, watchEffect } from 'vue'
import { bindProps, genericComponent, propsFactory, unbindProps, useRender } from '@/util'

// Types
import type { InjectionKey } from 'vue'
import type { FabMenuItem } from './fabMenu'
import type { VFabMenuSlots } from './VFabMenu.types'

export type { VFabMenuSlots } from './VFabMenu.types'

export interface FabMenuProvide {
  register: (item: FabMenuItem) => () => void
  order: (id: string) => number
  close: () => void
}

export const VFabMenuSymbol: InjectionKey<FabMenuProvide> = Symbol.for('vuetify:v-fab-menu')

function byDocumentPosition (a: FabMenuItem, b: FabMenuItem) {
  const position = toValue(a.el)!.compareDocumentPosition(toValue(b.el)!)

  return position & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1
}

export const makeVFabMenuProps = propsFactory({
  color: String,
  modelValue: Boolean,

  ...makeComponentProps(),
}, 'VFabMenu')

export const VFabMenu = genericComponent<VFabMenuSlots>()({
  name: 'VFabMenu',

  props: makeVFabMenuProps(),

  emits: {
    'update:modelValue': (value: boolean) => true,
  },

  setup (props, { slots }) {
    const fab = inject(VFabSymbol, null)

    if (!fab) throw new Error('[Vuetify] v-fab-menu must be placed inside v-fab')

    const isOpen = useProxiedModel(props, 'modelValue')
    const contentRef = shallowRef<HTMLElement>()
    const items = shallowRef<FabMenuItem[]>([])
    const id = `v-fab-menu-${useId()}`

    const menu = createFabMenu({
      id,
      isOpen,
      activator: fab.activatorEl,
      content: contentRef,
      items: () => items.value,
      direction: () => fab.position.value === 'top' ? 'down' : 'up',
    })

    watchEffect(onCleanup => {
      const el = fab.activatorEl()
      if (!el) return

      const activatorProps = {
        ...menu.activatorProps.value,
        onKeydown: menu.onKeydown,
        onFocusout: menu.onFocusout,
      }

      bindProps(el, activatorProps)
      onCleanup(() => unbindProps(el, activatorProps))
    })

    function register (item: FabMenuItem) {
      items.value = [...items.value, item].sort(byDocumentPosition)

      return () => {
        items.value = items.value.filter(other => other !== item)
      }
    }

    provide(VFabMenuSymbol, { register, order: menu.order, close: menu.close })

    provideDefaults({
      VFabMenuItem: {
        color: toRef(() => props.color),
      },
    })

    useRender(() => (
      <>
        { fab.containerEl.value && (
          <Teleport to={ fab.containerEl.value }>
            <div
              ref={ contentRef }
              id={ id }
              class={[
                'v-fab-menu',
                { 'v-fab-menu--active': isOpen.value },
                props.class,
              ]}
              style={[{ '--v-fab-menu-items': items.value.length }, props.style]}
              inert={ !isOpen.value }
              onKeydown={ menu.onKeydown }
              onFocusout={ menu.onFocusout }
            >
              { slots.default?.() }
            </div>
          </Teleport>
        )}
      </>
    ))

    return {}
  },
})

export type VFabMenu = InstanceType<typeof VFabMenu>
