// Utilities
import { weekInfo } from '../week'

describe('weekInfo', () => {
  it.each([
    'fr-MA',
    'ar-TN',
    'fr-SN',
    'en-NG',
    'es-CU',
    'pt-AO',
    'en-gh',
  ])('should start the week on Monday for %s', locale => {
    expect(weekInfo(locale)).toStrictEqual({ firstDay: 1, firstWeekSize: 1 })
  })

  it.each([
    'en-GG',
    'en-GI',
    'en-IM',
    'en-JE',
    'nb-SJ',
  ])('should use ISO weeks for %s', locale => {
    expect(weekInfo(locale)).toStrictEqual({ firstDay: 1, firstWeekSize: 4 })
  })

  it.each(['en', 'hi', 'sr-Latn'])('should not guess for %s, which has no country', locale => {
    expect(weekInfo(locale)).toBeNull()
  })
})
