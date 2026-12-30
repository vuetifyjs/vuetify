// Styles
import './VMenu.sass'

// Components
import { VDialogTransition } from '@/components/transitions'
import { VDefaultsProvider } from '@/components/VDefaultsProvider'
import { VOverlay } from '@/components/VOverlay'
import { makeVOverlayProps } from '@/components/VOverlay/VOverlay'

// Composables
import { forwardRefs } from '@/composables/forwardRefs'
import { useRtl } from '@/composables/locale'
import { useProxiedModel } from '@/composables/proxiedModel'
import { useScopeId } from '@/composables/scopeId'

// Utilities
import {
  computed,
  inject,
  mergeProps,
  onBeforeUnmount,
  onDeactivated,
  provide,
  ref,
  shallowRef, toRef,
  useId,
  watch,
} from 'vue'
import { VMenuSymbol } from './shared'
import {
  focusableChildren,
  focusChild,
  genericComponent,
  getActiveElement,
  getNextElement,
  omit,
  propsFactory,
  useRender,
} from '@/util'

// Types
import type { Component } from 'vue'
import type { OverlaySlots } from '@/components/VOverlay/VOverlay.types'

export const makeVMenuProps = propsFactory({
  _disableKeys: Boolean,
  id: String,
  submenu: Boolean,
  openOnArrow: {
    type: Boolean,
    default: true,
  },

  ...omit(makeVOverlayProps({
    captureFocus: true,
    closeDelay: 250,
    closeOnContentClick: true,
    locationStrategy: 'connected' as const,
    location: undefined,
    openDelay: 300,
    scrim: false,
    scrollStrategy: 'reposition' as const,
    transition: { component: VDialogTransition as Component },
  }), ['absolute']),
}, 'VMenu')

export const VMenu = genericComponent<OverlaySlots>()({
  name: 'VMenu',

  props: makeVMenuProps(),

  emits: {
    'update:modelValue': (value: boolean) => true,
    'click:outside': (e: MouseEvent) => true,
    afterEnter: () => true,
    afterLeave: () => true,
  },

  setup (props, { emit, slots }) {
    const isActive = useProxiedModel(props, 'modelValue')
    const { scopeId } = useScopeId()
    const { isRtl } = useRtl()

    const uid = useId()
    const id = toRef(() => props.id || `v-menu-${uid}`)

    const overlay = ref<VOverlay>()

    const parent = inject(VMenuSymbol, null)
    const openChildren = shallowRef(new Map<string, () => void>())
    let skipFocusRestore = false
    provide(VMenuSymbol, {
      register (childUid, close) {
        // Only one submenu open per level: close any already-open sibling first.
        for (const [otherUid, closeOther] of [...openChildren.value]) {
          if (otherUid !== childUid) closeOther()
        }
        openChildren.value.set(childUid, close)
      },
      unregister (childUid) {
        openChildren.value.delete(childUid)
      },
      closeParents (e) {
        const clickedOutside = !e || overlay.value?.contentEl?._clickOutside?.lastMousedownWasOutside
        skipFocusRestore = !!parent

        setTimeout(() => {
          if (!openChildren.value.size &&
            !props.persistent &&
            clickedOutside
          ) {
            isActive.value = false
            parent?.closeParents(e)
          } else {
            skipFocusRestore = false
          }
        }, 40)
      },
      rootOpenedByHover: props.submenu && parent
        ? parent.rootOpenedByHover
        : () => overlay.value?.openedByHover ?? false,
      skipFocusRestore: () => skipFocusRestore,
    })

    onBeforeUnmount(() => parent?.unregister(uid))
    onDeactivated(() => isActive.value = false)

    watch(isActive, val => {
      if (val) {
        skipFocusRestore = false
        parent?.register(uid, () => {
          skipFocusRestore = true
          isActive.value = false
        })
      } else {
        parent?.unregister(uid)

        // close a submenu branch
        for (const [, closeChild] of [...openChildren.value]) closeChild()
      }
    }, { immediate: true })

    // arrows would otherwise reach the activator, where another menu may answer them
    watch(isActive, val => {
      if (val && props.contextMenu) focusContentEl()
    }, { flush: 'post' })

    // content stays hidden until the location strategy places it, and hidden elements reject focus
    function focusContentEl (attempt = 1) {
      const el = overlay.value?.contentEl
      if (!el || !isActive.value || el.contains(getActiveElement())) return
      el.focus({ preventScroll: true })
      if (!el.contains(getActiveElement()) && attempt <= 10) {
        requestAnimationFrame(() => focusContentEl(attempt + 1))
      }
    }

    function onKeydown (e: KeyboardEvent) {
      if (props.disabled) return
      if (['ArrowLeft', 'ArrowRight'].includes(e.key) && (e.altKey || e.ctrlKey || e.metaKey)) return

      if (e.key === 'Tab') {
        if (props.submenu && !props.retainFocus) {
          e.preventDefault()
          isActive.value = false
          overlay.value?.activatorEl?.focus()
          return
        }
        const nextElement = getNextElement(
          focusableChildren(overlay.value?.contentEl as Element, false),
          e.shiftKey ? 'prev' : 'next',
          (el: HTMLElement) => el.tabIndex >= 0
        )
        if (!nextElement && !props.retainFocus) {
          isActive.value = false
        }
      } else if (props.submenu && e.key === (isRtl.value ? 'ArrowRight' : 'ArrowLeft')) {
        isActive.value = false
        overlay.value?.activatorEl?.focus()
      } else if (e.target === overlay.value?.contentEl && ['ArrowUp', 'ArrowDown'].includes(e.key)) {
        e.preventDefault()
        setInitialFocus(e)
      }
    }

    function setInitialFocus (e: KeyboardEvent) {
      const el = overlay.value?.contentEl

      if (!el || !isActive.value) return
      if (!['ArrowUp', 'ArrowDown'].includes(e.key)) return

      const focusable = focusableChildren(el)
      const focusTarget = e.key === 'ArrowUp' ? focusable.at(-1) : focusable[0]
      const focusTargetRole = focusTarget?.getAttribute('role') ?? ''

      const selectedOption = ['option', 'listbox'].includes(focusTargetRole) &&
        focusable.find(
          child => child.getAttribute('role') === 'option' &&
            child.getAttribute('aria-selected') === 'true' &&
            child.offsetParent != null
        )

      if (selectedOption) {
        selectedOption.focus()
      } else {
        focusChild(el, e.key === 'ArrowDown' ? 'next' : 'prev')
      }
    }

    function onActivatorKeydown (e: KeyboardEvent) {
      if (props.disabled || props._disableKeys || e.isComposing) return
      if (['ArrowLeft', 'ArrowRight'].includes(e.key) && (e.altKey || e.ctrlKey || e.metaKey)) return

      const el = overlay.value?.contentEl
      if (el && isActive.value) {
        if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
          if (!props.openOnArrow) return
          e.preventDefault()
          e.stopImmediatePropagation()
          focusChild(el, e.key === 'ArrowDown' ? 'next' : 'prev')
        } else if (props.submenu) {
          if (e.key === (isRtl.value ? 'ArrowRight' : 'ArrowLeft')) {
            isActive.value = false
            overlay.value?.activatorEl?.focus()
          } else if (e.key === (isRtl.value ? 'ArrowLeft' : 'ArrowRight')) {
            e.preventDefault()
            focusChild(el, 'first')
          }
        }
      } else if (
        props.submenu
          ? e.key === (isRtl.value ? 'ArrowLeft' : 'ArrowRight')
          : props.openOnArrow && !props.contextMenu && ['ArrowDown', 'ArrowUp'].includes(e.key)
      ) {
        isActive.value = true
        e.preventDefault()
        focusContentWhenReady(e)
      }
    }

    function focusContentWhenReady (e: KeyboardEvent, attempt = 1) {
      if (!isActive.value) return
      const el = overlay.value?.contentEl
      if (el?.contains(getActiveElement())) return
      if (el && focusableChildren(el).length) {
        if (['ArrowUp', 'ArrowDown'].includes(e.key)) {
          setInitialFocus(e)
        } else {
          onActivatorKeydown(e)
        }
        if (el.contains(getActiveElement())) return
      }
      if (attempt <= 10) {
        requestAnimationFrame(() => focusContentWhenReady(e, attempt + 1))
      }
    }

    const activatorProps = computed(() =>
      mergeProps({
        'aria-haspopup': 'menu',
        'aria-expanded': String(isActive.value),
        'aria-controls': id.value,
        onKeydown: onActivatorKeydown,
      }, props.activatorProps)
    )

    useRender(() => {
      const overlayProps = VOverlay.filterProps(props)

      return (
        <VOverlay
          ref={ overlay }
          id={ id.value }
          class={[
            'v-menu',
            props.class,
          ]}
          style={ props.style }
          { ...overlayProps }
          v-model={ isActive.value }
          absolute
          _submenu={ props.submenu }
          activatorProps={ activatorProps.value }
          contentProps={ props.contextMenu ? mergeProps({ tabindex: -1 }, props.contentProps) : props.contentProps }
          location={ props.location ?? (props.submenu ? 'end' : 'bottom') }
          onKeydown={ onKeydown }
          onClick:outside={ e => emit('click:outside', e) }
          onAfterEnter={ () => emit('afterEnter') }
          onAfterLeave={ () => emit('afterLeave') }
          { ...scopeId }
        >
          {{
            activator: slots.activator,
            default: (...args) => (
              <VDefaultsProvider root="VMenu">
                { slots.default?.(...args) }
              </VDefaultsProvider>
            ),
          }}
        </VOverlay>
      )
    })

    return forwardRefs({ id, ΨopenChildren: openChildren }, overlay)
  },
})

export type VMenu = InstanceType<typeof VMenu>
