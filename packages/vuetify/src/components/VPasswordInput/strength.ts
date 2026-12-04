// Utilities
import { computed, toRef, toValue } from 'vue'
import { clamp } from '@/util'

// Types
import type { MaybeRefOrGetter } from 'vue'
import type { PasswordScorer, PasswordStrengthLevel } from './VPasswordInput.types'

const charsets = [
  [/\p{Ll}/u, 26],
  [/\p{Lu}/u, 26],
  [/\d/, 10],
  [/[^\p{Ll}\p{Lu}\d]/u, 33],
] as const

// Naive charset entropy without dictionary checks, "Password1!" scores fair. Real estimates need a scorer like zxcvbn
export function scorePassword (value: string): number {
  const chars = [...value]
  const unique = new Set(chars).size
  const length = unique + (chars.length - unique) / 4
  const pool = charsets.reduce((sum, [pattern, size]) => pattern.test(value) ? sum + size : sum, 0)

  return clamp(length * Math.log2(pool || 1) / 140, 0, 1)
}

export function usePasswordStrength (options: {
  value: MaybeRefOrGetter<string | null | undefined>
  scorer: MaybeRefOrGetter<PasswordScorer>
  levels: MaybeRefOrGetter<readonly PasswordStrengthLevel[]>
}) {
  // computed: external scorers (zxcvbn) are expensive and the score is read several times per render
  const score = computed(() => {
    const value = toValue(options.value)
    return value ? clamp(toValue(options.scorer)(value), 0, 1) : 0
  })

  const index = toRef(() => {
    const count = toValue(options.levels).length
    return toValue(options.value) ? Math.min(count - 1, Math.floor(score.value * count)) : -1
  })

  const level = toRef(() => toValue(options.levels)[index.value] as PasswordStrengthLevel | undefined)

  return { score, index, level }
}
