// Styles
import './VFloatingToolbar.sass'

// Composables
import { makeBorderProps, useBorder } from '@/composables/border'
import { useBackgroundColor } from '@/composables/color'
import { makeComponentProps } from '@/composables/component'
import { provideDefaults } from '@/composables/defaults'
import { makeElevationProps, useElevation } from '@/composables/elevation'
import { makeLocationProps, useLocation } from '@/composables/location'
import { makePositionProps, usePosition } from '@/composables/position'
import { makeRoundedProps, useRounded } from '@/composables/rounded'
import { makeTagProps } from '@/composables/tag'
import { makeThemeProps, provideTheme } from '@/composables/theme'

// Utilities
import { toRef } from 'vue'
import { genericComponent, propsFactory, useRender } from '@/util'

// Types
import type { PropType } from 'vue'
import type { VFloatingToolbarSlots } from './VFloatingToolbar.types'

export type { VFloatingToolbarSlots }

export const makeVFloatingToolbarProps = propsFactory({
  collapsed: Boolean,
  color: String,
  direction: {
    type: String as PropType<'horizontal' | 'vertical'>,
    default: 'horizontal',
  },

  ...makeBorderProps(),
  ...makeComponentProps(),
  ...makeElevationProps(),
  ...makeLocationProps(),
  ...makePositionProps(),
  ...makeRoundedProps(),
  ...makeTagProps(),
  ...makeThemeProps(),
}, 'VFloatingToolbar')

export const VFloatingToolbar = genericComponent<VFloatingToolbarSlots>()({
  name: 'VFloatingToolbar',

  props: makeVFloatingToolbarProps(),

  setup (props, { slots }) {
    const { backgroundColorClasses, backgroundColorStyles } = useBackgroundColor(() => props.collapsed ? undefined : props.color)
    const { borderClasses } = useBorder(props)
    const { elevationClasses } = useElevation(props)
    const { locationStyles } = useLocation(props)
    const { positionClasses } = usePosition(props)
    const { roundedClasses, roundedStyles } = useRounded(props)
    const { themeClasses } = provideTheme(props)

    const side = toRef(() => props.location?.split(' ')[0])

    provideDefaults({
      VBtn: {
        variant: 'text',
      },
    })

    function genGroup (name: 'prepend' | 'append') {
      return (
        <div class={ `v-floating-toolbar__${name}` } inert={ props.collapsed }>
          <div class="v-floating-toolbar__group">
            { slots[name]?.() }
          </div>
        </div>
      )
    }

    useRender(() => (
      <props.tag
        class={[
          'v-floating-toolbar',
          `v-floating-toolbar--${props.direction}`,
          {
            'v-floating-toolbar--collapsed': props.collapsed,
            [`v-floating-toolbar--location-${side.value}`]: !!side.value,
          },
          backgroundColorClasses.value,
          borderClasses.value,
          props.collapsed ? undefined : elevationClasses.value,
          positionClasses.value,
          roundedClasses.value,
          themeClasses.value,
          props.class,
        ]}
        style={[
          backgroundColorStyles.value,
          locationStyles.value,
          roundedStyles.value,
          props.style,
        ]}
      >
        { slots.prepend && genGroup('prepend') }
        { slots.default?.() }
        { slots.append && genGroup('append') }
      </props.tag>
    ))

    return {}
  },
})

export type VFloatingToolbar = InstanceType<typeof VFloatingToolbar>
