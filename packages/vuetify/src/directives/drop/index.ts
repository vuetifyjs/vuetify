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

export interface DropDirectiveBinding extends Omit<DirectiveBinding, 'modifiers' | 'value'> {
  value?: DropDirectiveOptions | DropDirectiveOptions['onDrop'] | false | null
}

interface DropInstance {
  options: DropDirectiveOptions
  destroy: () => void
}

const instances = new WeakMap<HTMLElement, DropInstance>()

function normalize (binding: DropDirectiveBinding): DropDirectiveOptions | null {
  const { value } = binding
  if (!value) return null
  if (isFunction(value)) return { onDrop: value }

  return value
}

function setup (el: HTMLElement, options: DropDirectiveOptions) {
  const instance: DropInstance = {
    options,
    destroy: () => {},
  }

  instance.destroy = registerZone({
    el: () => el,
    group: () => instance.options.group,
    canDrop: payload => instance.options.canDrop?.(payload) !== false,
    drop: (payload, position) => instance.options.onDrop(payload, position),
  })

  instances.set(el, instance)
}

function mounted (el: HTMLElement, binding: DropDirectiveBinding) {
  const options = normalize(binding)
  if (options) setup(el, options)
}

function updated (el: HTMLElement, binding: DropDirectiveBinding) {
  const options = normalize(binding)
  if (!options) return unmounted(el)

  const instance = instances.get(el)
  if (!instance) return setup(el, options)

  instance.options = options
}

function unmounted (el: HTMLElement) {
  const instance = instances.get(el)
  if (!instance) return

  instance.destroy()
  instances.delete(el)
}

export const Drop = {
  mounted,
  updated,
  unmounted,
}

export default Drop
