// Composables
import { createSegmentMask } from './segments'
import { createTokenMask } from './tokens'

// Utilities
import { computed, toRef } from 'vue'
import { consoleError, isArray, isFunction, isString } from '@/util'

// Types
import type { MaskContext, MaskEditResult, MaskEngine, MaskOptions, MaskPattern, MaskSegment, MaskToken } from './mask.types'

export type { MaskContext, MaskEditResult, MaskEngine, MaskOptions, MaskPattern, MaskSegment, MaskToken }

export interface MaskProps {
  mask: MaskOptions['mask'] | MaskOptions | undefined
}

const removedPresets = ['credit-card', 'date', 'date-time', 'iso-date', 'iso-date-time', 'phone', 'social', 'time', 'time-with-seconds']

// moves a value to another engine, the caret stays after the same number of filled places
export function remask (from: MaskEngine, to: MaskEngine, value: string, caret: number): MaskEditResult {
  const places = Array.from(value.slice(0, caret)).filter((_, index) => !from.isDelimiter(value, index)).length
  const next = to.format(from.unformat(value), true)
  let at = 0

  for (let seen = 0; at < next.length && seen < places; at++) {
    if (!to.isDelimiter(next, at)) seen++
  }

  return { value: next, caret: at }
}

export function createMask (options: MaskOptions): MaskContext {
  const { mask, tokens, slot = '_' } = options
  const strip = new RegExp(String.raw`[^\p{L}\p{N}${slot.replace(/[\\\]^-]/g, String.raw`\$&`)}]`, 'gu')

  function build (pattern: MaskPattern): MaskEngine {
    if (isString(pattern)) return createTokenMask(pattern, tokens, slot)
    if (isArray(pattern)) return createSegmentMask(pattern, slot)
    return pattern
  }

  if (isString(mask) && removedPresets.includes(mask)) {
    consoleError(`Mask preset '${mask}' was removed, pass the pattern instead`)
  }

  const engine = isFunction(mask) ? undefined : build(mask)

  function resolve (value: string) {
    return engine ?? build((mask as (value: string) => MaskPattern)(value.replace(strip, '')))
  }

  // a function mask picks its engine from the value the edit leads to
  function settle (from: MaskEngine, next: MaskEditResult) {
    const to = resolve(next.value)
    return to.template === from.template
      ? next
      : remask(from, to, next.value, next.caret)
  }

  function insert (value: string, start: number, end: number, text: string) {
    const from = resolve(value)
    const to = resolve(value.slice(0, start) + text + value.slice(end))

    if (to.template === from.template) {
      return settle(from, from.insert(value, start, end, text))
    }

    const moved = remask(from, to, value, start)
    const next = to.insert(moved.value, moved.caret, remask(from, to, value, end).caret, text)

    return next.value === moved.value
      ? { value, caret: start }
      : settle(to, next)
  }

  function erase (value: string, start: number, end: number, forward: boolean) {
    const from = resolve(value)
    return settle(from, from.erase(value, start, end, forward))
  }

  return {
    resolve,
    format: (value, unformatted) => resolve(value).format(value, unformatted),
    unformat: text => resolve(text).unformat(text),
    isDelimiter: (text, index) => resolve(text).isDelimiter(text, index),
    isComplete: text => resolve(text).isComplete(text),
    hint: text => resolve(text).hint(text),
    insert,
    erase,
  }
}

export function toMaskOptions (mask: MaskProps['mask']): MaskOptions {
  return isString(mask) || isArray(mask) || isFunction(mask) || (mask && !('mask' in mask))
    ? { mask: mask ?? '' }
    : mask ?? { mask: '' }
}

export function useMask (props: MaskProps) {
  const core = computed(() => createMask(toMaskOptions(props.mask)))

  function mask (text: string | null | undefined) {
    return isString(text) ? core.value.format(text, true) : ''
  }

  function unmask (text: string | null | undefined) {
    return isString(text) ? core.value.unformat(text) : null
  }

  return {
    isDelimiter: (text: string, index: number) => core.value.isDelimiter(text, index),
    isValid: (text: string) => !!text && unmask(text) === unmask(mask(text)),
    isComplete: (text: string) => core.value.isComplete(text),
    mask,
    unmask,
    insert: (value: string, start: number, end: number, text: string) =>
      core.value.insert(value, start, end, text),
    erase: (value: string, start: number, end: number, forward: boolean) =>
      core.value.erase(value, start, end, forward),
    template: toRef(() => core.value.resolve('').template),
  }
}
