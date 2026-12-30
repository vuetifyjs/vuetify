// Composables
import { createRulesPlugin, useRules } from '..'
import { createLocale } from '@/composables/locale'

// Utilities
import { createApp, effectScope } from 'vue'

// Types
import type { RuleAliases } from '../rules'

describe('rules', () => {
  let rules: RuleAliases
  let scope: ReturnType<typeof effectScope>

  beforeEach(() => {
    scope = effectScope()
    const app = createApp({})
    app.use(createRulesPlugin({}, scope.run(() => createLocale())!))
    rules = app.runWithContext(() => useRules())
  })

  afterEach(() => scope.stop())

  it.each(['', 'g', 'y', 'gy', 'i', 'u'])('should validate the same value repeatedly with flags "%s"', flags => {
    const rule = rules.pattern(new RegExp('^abc$', flags), 'Invalid value') as (value: any) => boolean | string

    expect([rule('abc'), rule('abc'), rule('abc')]).toEqual([true, true, true])
    expect(rule('xyz')).toBe('Invalid value')
    expect(rule('abc')).toBe(true)
    expect(rule('')).toBe(true)
    expect(rule(null)).toBe(true)
    expect(rule(undefined)).toBe(true)
  })

  it('should validate independently of the supplied pattern position', () => {
    const pattern = /abc/g
    pattern.lastIndex = 2
    const rule = rules.pattern(pattern) as (value: string) => boolean | string

    expect(rule('abc')).toBe(true)
    expect(pattern.lastIndex).toBe(2)
  })

  it('should preserve case insensitive and sticky matching', () => {
    const rule = rules.pattern(/abc/iy, 'Invalid value') as (value: string) => boolean | string

    expect(rule('ABC')).toBe(true)
    expect(rule('ABC')).toBe(true)
    expect(rule('xABC')).toBe('Invalid value')
  })
})
