// Components
import { VFabMenuSymbol } from './VFabMenu'
import { makeVBtnProps, VBtn } from '@/components/VBtn/VBtn'

// Utilities
import { inject, onBeforeUnmount, onMounted, shallowRef, useId } from 'vue'
import { genericComponent, propsFactory, useRender } from '@/util'

// Types
import type { VBtnSlots } from '@/components/VBtn/VBtn'

export const makeVFabMenuItemProps = propsFactory({
  ...makeVBtnProps({ rounded: 'pill' }),
}, 'VFabMenuItem')

export const VFabMenuItem = genericComponent<VBtnSlots>()({
  name: 'VFabMenuItem',

  inheritAttrs: false,

  props: makeVFabMenuItemProps(),

  setup (props, { attrs, slots }) {
    const menu = inject(VFabMenuSymbol, null)

    if (!menu) throw new Error('[Vuetify] v-fab-menu-item must be placed inside v-fab-menu')

    const id = useId()
    const btnRef = shallowRef<VBtn>()
    let unregister: (() => void) | undefined

    onMounted(() => {
      unregister = menu.register({
        id,
        el: () => btnRef.value?.$el,
        disabled: () => props.disabled,
      })
    })

    onBeforeUnmount(() => unregister?.())

    useRender(() => {
      const btnProps = VBtn.filterProps(props)

      return (
        <div
          class="v-fab-menu-item"
          style={{ '--v-fab-menu-item-order': menu.order(id) }}
          onClick={ () => menu.close() }
        >
          <VBtn
            ref={ btnRef }
            { ...btnProps }
            { ...attrs }
            v-slots={ slots }
          />
        </div>
      )
    })

    return {}
  },
})

export type VFabMenuItem = InstanceType<typeof VFabMenuItem>
