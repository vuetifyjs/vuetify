// Styles
import './VTooltip.sass'

// Components
import { VOverlay } from '@/components/VOverlay'
import { makeVOverlayProps } from '@/components/VOverlay/VOverlay'

// Composables
import { useColor } from '@/composables/color'
import { forwardRefs } from '@/composables/forwardRefs'
import { useProxiedModel } from '@/composables/proxiedModel'
import { useScopeId } from '@/composables/scopeId'

// Utilities
import { computed, mergeProps, onScopeDispose, ref, toRef, useId, watch } from 'vue'
import { genericComponent, getCurrentInstance, omit, propsFactory, useRender } from '@/util'

// Types
import type { StrategyProps } from '@/components/VOverlay/locationStrategies'
import type { OverlaySlots } from '@/components/VOverlay/VOverlay'

const TOUCH_CLOSE_DELAY = 1500

export const makeVTooltipProps = propsFactory({
  id: String,
  interactive: Boolean,
  text: String,
  color: String,

  ...omit(makeVOverlayProps({
    closeOnBack: false,
    location: 'end' as const,
    locationStrategy: 'connected' as const,
    eager: true,
    minWidth: 0,
    offset: 10,
    openOnClick: false,
    openOnHover: true,
    origin: 'auto' as const,
    scrim: false,
    scrollStrategy: 'reposition' as const,
    transition: null,
  }), [
    'absolute',
    'contextMenu',
    'retainFocus',
    'captureFocus',
    'disableInitialFocus',
  ]),
}, 'VTooltip')

export const VTooltip = genericComponent<OverlaySlots>()({
  name: 'VTooltip',

  props: makeVTooltipProps(),

  emits: {
    'update:modelValue': (value: boolean) => true,
    'click:outside': (e: MouseEvent) => true,
    afterEnter: () => true,
    afterLeave: () => true,
  },

  setup (props, { emit, slots }) {
    const isActive = useProxiedModel(props, 'modelValue')
    const vm = getCurrentInstance('VTooltip')
    // model-value with nothing listening keeps it on, so Escape and outside clicks go to the overlays below
    const isPinned = toRef(() => props.modelValue && !(
      vm.vnode.props?.['onUpdate:modelValue'] || vm.vnode.props?.['onUpdate:model-value']
    ))
    const { scopeId } = useScopeId()

    const { colorClasses, colorStyles } = useColor(() => ({
      background: props.color,
    }))

    const uid = useId()
    const id = toRef(() => props.id || `v-tooltip-${uid}`)
    const descriptionId = toRef(() => props.contentProps?.id || id.value)

    const overlay = ref<VOverlay>()

    const location = computed(() => {
      return props.location.split(' ').length > 1
        ? props.location
        : props.location + ' center' as StrategyProps['location']
    })

    const origin = computed(() => {
      return (
        props.origin === 'auto' ||
        props.origin === 'overlap' ||
        props.origin.split(' ').length > 1 ||
        props.location.split(' ').length > 1
      ) ? props.origin
        : props.origin + ' center' as StrategyProps['origin']
    })

    const transition = toRef(() => {
      if (props.transition != null) return props.transition
      return isActive.value ? 'scale-transition' : 'fade-transition'
    })

    let touchCloseTimeout = -1
    function clearTouchClose () {
      window.clearTimeout(touchCloseTimeout)
    }
    function scheduleTouchClose () {
      clearTouchClose()
      touchCloseTimeout = window.setTimeout(() => isActive.value = false, TOUCH_CLOSE_DELAY)
    }
    watch(() => isActive.value && !!overlay.value?.openedByTouch, (val, _, onCleanup) => {
      clearTouchClose()
      if (!val) return

      window.addEventListener('touchend', scheduleTouchClose, { passive: true })
      window.addEventListener('touchcancel', scheduleTouchClose, { passive: true })
      onCleanup(() => {
        window.removeEventListener('touchend', scheduleTouchClose)
        window.removeEventListener('touchcancel', scheduleTouchClose)
      })
    })
    onScopeDispose(clearTouchClose)

    const activatorProps = computed(() =>
      mergeProps({
        'aria-describedby': descriptionId.value,
      }, props.activatorProps)
    )

    useRender(() => {
      const overlayProps = VOverlay.filterProps(props)

      return (
        <VOverlay
          ref={ overlay }
          class={[
            'v-tooltip',
            { 'v-tooltip--interactive': props.interactive },
            props.class,
          ]}
          style={[
            props.style,
          ]}
          id={ id.value }
          { ...overlayProps }
          persistent={ props.persistent || isPinned.value }
          noClickAnimation={ props.noClickAnimation || isPinned.value }
          contentClass={[
            colorClasses.value,
            props.contentClass,
          ]}
          contentProps={ mergeProps(
            { style: [colorStyles.value], role: 'tooltip', onTouchstart: clearTouchClose },
            props.contentProps,
          )}
          modelValue={ isPinned.value || isActive.value }
          onUpdate:modelValue={ (value: boolean) => isActive.value = value }
          transition={ transition.value }
          absolute
          location={ location.value }
          origin={ origin.value }
          activatorProps={ activatorProps.value }
          _disableGlobalStack
          _openOnTouchHold
          onClick:outside={ e => emit('click:outside', e) }
          onAfterEnter={ () => emit('afterEnter') }
          onAfterLeave={ () => emit('afterLeave') }
          { ...scopeId }
        >
          {{
            activator: slots.activator,
            default: (...args) => slots.default?.(...args) ?? props.text,
          }}
        </VOverlay>
      )
    })

    return forwardRefs({}, overlay)
  },
})

export type VTooltip = InstanceType<typeof VTooltip>
