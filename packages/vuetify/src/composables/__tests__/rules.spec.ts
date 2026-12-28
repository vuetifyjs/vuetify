// Composables
import { createRules } from '../rules/rules'

// Types
import type { LocaleInstance } from '../locale'

describe('rules', () => {
  const { aliases } = createRules(undefined, { t: (key: string) => key } as LocaleInstance)

  const optional = {
    email: aliases.email(),
    number: aliases.number(),
    integer: aliases.integer(),
    capital: aliases.capital(),
    maxLength: aliases.maxLength(3),
    minLength: aliases.minLength(3),
    strictLength: aliases.strictLength(3),
    exclude: aliases.exclude(['a']),
    pattern: aliases.pattern(/^a$/),
  }

  describe.each(Object.entries(optional))('%s', (name, rule) => {
    it.each([null, undefined, ''])('should accept %j', value => {
      expect((rule as (v: unknown) => unknown)(value)).toBe(true)
    })
  })

  it('should still reject invalid values', () => {
    expect((aliases.integer() as (v: string) => unknown)('1.5')).toBe('$vuetify.rules.integer')
    expect((aliases.capital() as (v: string) => unknown)('Ab')).toBe('$vuetify.rules.capital')
    expect((aliases.exclude(['a']) as (v: string) => unknown)('abc')).toBe('$vuetify.rules.exclude')
  })
})
