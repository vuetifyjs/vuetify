// Composables
import { useToggleScope } from '@/composables/toggleScope'

// Utilities
import { toRef, toValue } from 'vue'
import { getActiveElement, useClickOutside, useRovingFocus } from '@/util'

// Types
import type { MaybeRefOrGetter, Ref } from 'vue'

export type FabMenuDirection = 'up' | 'down'

export interface FabMenuItem {
  id: string
  el: MaybeRefOrGetter<HTMLElement | null | undefined>
  disabled?: MaybeRefOrGetter<boolean>
}

export interface FabMenuOptions {
  id: MaybeRefOrGetter<string>
  isOpen: Ref<boolean>
  activator: MaybeRefOrGetter<HTMLElement | null | undefined>
  content: MaybeRefOrGetter<HTMLElement | null | undefined>
  items: () => readonly FabMenuItem[]
  direction: MaybeRefOrGetter<FabMenuDirection>
}

export function createFabMenu (options: FabMenuOptions) {
  const { isOpen } = options

  // Tab follows reading order (activator, then items); arrows follow the stack as it appears on screen
  function stack (): FabMenuItem[] {
    const activator = { id: `${toValue(options.id)}-activator`, el: options.activator }
    const items = options.items()

    return toValue(options.direction) === 'up' ? [...items, activator] : [activator, ...items]
  }

  const roving = useRovingFocus(stack, { orientation: 'vertical' })

  function contains (node: Node | null) {
    return [options.activator, options.content].some(el => !!node && !!toValue(el)?.contains(node))
  }

  function order (id: string) {
    const items = options.items()
    const index = items.findIndex(item => item.id === id)

    return toValue(options.direction) === 'up' ? items.length - 1 - index : index
  }

  function open () {
    isOpen.value = true
  }

  function close (restoreFocus = true) {
    if (!isOpen.value) return

    const hadFocus = contains(getActiveElement())
    isOpen.value = false

    if (restoreFocus && hadFocus) toValue(options.activator)?.focus()
  }

  function toggle () {
    if (isOpen.value) close()
    else open()
  }

  function onKeydown (e: KeyboardEvent) {
    if (!isOpen.value) return

    if (e.key === 'Escape') {
      e.preventDefault()
      e.stopPropagation()
      close()
      return
    }

    const current = stack().find(item => toValue(item.el)?.contains(e.target as Node))
    if (!current) return

    roving.focusedId.value = current.id
    roving.onKeydown(e)
  }

  function onFocusout (e: FocusEvent) {
    if (e.relatedTarget && !contains(e.relatedTarget as Node)) close(false)
  }

  useToggleScope(isOpen, () => {
    useClickOutside([options.activator, options.content], () => close(false))
  })

  const activatorProps = toRef(() => ({
    'aria-expanded': isOpen.value,
    'aria-controls': toValue(options.id),
    onClick: toggle,
  }))

  return { activatorProps, order, open, close, toggle, onKeydown, onFocusout }
}
