// Utilities
import { registerZone } from '../drag/source'
import { isFunction } from '@/util'

// Types
import type { DirectiveBinding } from 'vue'
import type { DropPayload, DropPosition } from '../drag/source'

export interface DropDirectiveOptions<T = unknown> {
  group?: string
  canDrop?: (payload: DropPayload<T>) => boolean
  onDrop: (payload: DropPayload<T>, position: DropPosition) => void
}

export interface DropDirectiveBinding extends Omit<DirectiveBinding, 'value'> {
  value?: DropDirectiveOptions | DropDirectiveOptions['onDrop'] | null
}

const zones = new WeakMap<HTMLElement, { options: DropDirectiveOptions, destroy: () => void }>()

function normalize (value: DropDirectiveBinding['value']): DropDirectiveOptions | null {
  if (!value) return null
  return isFunction(value) ? { onDrop: value } : value
}

function mounted (el: HTMLElement, binding: DropDirectiveBinding) {
  const options = normalize(binding.value)
  if (!options) return
  const entry = { options, destroy: () => {} }
  entry.destroy = registerZone({
    el: () => el,
    group: () => entry.options.group,
    canDrop: payload => entry.options.canDrop?.(payload) !== false,
    drop: (payload, position) => entry.options.onDrop(payload, position),
  })
  zones.set(el, entry)
}

function updated (el: HTMLElement, binding: DropDirectiveBinding) {
  const options = normalize(binding.value)
  const entry = zones.get(el)
  if (!options) return unmounted(el)
  if (!entry) return mounted(el, binding)
  entry.options = options
}

function unmounted (el: HTMLElement) {
  zones.get(el)?.destroy()
  zones.delete(el)
}

export const Drop = {
  mounted,
  updated,
  unmounted,
}

export default Drop
