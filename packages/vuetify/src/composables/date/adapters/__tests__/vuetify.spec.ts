// Utilities
import timezoneMock from 'timezone-mock'
import { StringDateAdapter } from '../string'
import { VuetifyDateAdapter } from '../vuetify'

// Types
import type { TimeZone } from 'timezone-mock'

describe('vuetify date adapter', () => {
  it('returns weekdays based on locale', () => {
    let instance = new VuetifyDateAdapter({ locale: 'en-us' })

    expect(instance.getWeekdays()).toStrictEqual(['S', 'M', 'T', 'W', 'T', 'F', 'S'])

    instance = new VuetifyDateAdapter({ locale: 'sv-se' })

    expect(instance.getWeekdays()).toStrictEqual(['M', 'T', 'O', 'T', 'F', 'L', 'S'])
  })

  it('uses custom weekday format functions', () => {
    const narrow = ['ig', 'al', 'ar', 'az', 'og', 'or', 'lr']
    const calls: Array<[number, string, string]> = []
    const instance = new VuetifyDateAdapter({
      locale: 'eu',
      formats: {
        weekdayNarrow: (date, formatString, locale) => {
          calls.push([date.getDay(), formatString, locale])
          return narrow[date.getDay()]
        },
      },
    })

    expect(instance.getWeekdays(1)).toStrictEqual(['al', 'ar', 'az', 'og', 'or', 'lr', 'ig'])
    expect(calls[0]).toStrictEqual([1, 'weekdayNarrow', 'eu'])
    expect(calls).toHaveLength(7)
  })

  it('uses custom formats for each weekday width', () => {
    const instance = new VuetifyDateAdapter({
      locale: 'en-us',
      formats: {
        weekday: date => `long-${date.getDay()}`,
        weekdayShort: date => `short-${date.getDay()}`,
        weekdayNarrow: date => `narrow-${date.getDay()}`,
      },
    })

    expect(instance.getWeekdays(1, 'long')).toStrictEqual(['long-1', 'long-2', 'long-3', 'long-4', 'long-5', 'long-6', 'long-0'])
    expect(instance.getWeekdays(1, 'short')).toStrictEqual(['short-1', 'short-2', 'short-3', 'short-4', 'short-5', 'short-6', 'short-0'])
    expect(instance.getWeekdays(1, 'narrow')).toStrictEqual([
      'narrow-1', 'narrow-2', 'narrow-3', 'narrow-4', 'narrow-5', 'narrow-6', 'narrow-0',
    ])
  })

  it('falls back to Intl when a weekday width has no custom function', () => {
    const instance = new VuetifyDateAdapter({
      locale: 'en-us',
      formats: { weekdayNarrow: () => 'custom' },
    })

    expect(instance.getWeekdays(1)).toStrictEqual(['custom', 'custom', 'custom', 'custom', 'custom', 'custom', 'custom'])
    expect(instance.getWeekdays(1, 'short')).toStrictEqual(['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'])
  })

  it('passes string dates to custom weekday format functions in the string adapter', () => {
    const instance = new StringDateAdapter({
      locale: 'eu',
      formats: { weekdayNarrow: date => date.slice(-2) },
    })

    expect(instance.getWeekdays(1)).toStrictEqual(['03', '04', '05', '06', '07', '08', '09'])
  })

  it('formats dates', () => {
    let instance = new VuetifyDateAdapter({ locale: 'en-gb' })
    expect(instance.format(new Date(2000, 0, 1, 13), 'fullTime')).toBe('13:00')

    instance = new VuetifyDateAdapter({ locale: 'en-us' })
    expect(instance.format(new Date(2000, 0, 1, 13), 'fullTime')).toBe('1:00 PM')
    expect(instance.format(new Date(2000, 0, 1, 13), 'fullTime12h')).toBe('1:00 PM')
    expect(instance.format(new Date(2000, 0, 1, 13), 'fullTime24h')).toBe('13:00')

    // These don't match the date-io spec
    expect(instance.format(new Date(2000, 0, 1, 13), 'fullDateTime')).toBe('Jan 1, 2000, 1:00 PM')
    expect(instance.format(new Date(2000, 0, 1, 13), 'fullDateTime12h')).toBe('Jan 1, 2000, 1:00 PM')
    expect(instance.format(new Date(2000, 0, 1, 13), 'fullDateTime24h')).toBe('Jan 1, 2000, 13:00')

    const keyboardDateTime12hFormat = '01/01/2000 1:00 PM'
    expect(instance.format(new Date(2000, 0, 1, 13), 'keyboardDateTime')).toBe(keyboardDateTime12hFormat)
    expect(instance.format(new Date(2000, 0, 1, 13), 'keyboardDateTime12h')).toBe(keyboardDateTime12hFormat)
    expect(instance.format(new Date(2000, 0, 1, 13), 'keyboardDateTime24h')).toBe('01/01/2000 13:00')

    expect(instance.format(new Date(2000, 0, 1), 'fullDateWithWeekday')).toBe('Saturday, January 1, 2000')

    instance = new VuetifyDateAdapter({ locale: 'sv-SE' })

    expect(instance.format(new Date(2000, 0, 1), 'fullDateWithWeekday')).toBe('lördag 1 januari 2000')
  })

  it.each([
    'UTC',
    'US/Pacific',
    'Europe/London',
    'Brazil/East',
    'Australia/Adelaide',
    'Etc/GMT-2',
    'Etc/GMT-4',
    'Etc/GMT+4',
  ])('handles timezone %s when parsing date without time', timezone => {
    // locale option here has no impact on timezone
    const instance = new VuetifyDateAdapter({ locale: 'en-us' })

    const str = '2001-01-01'

    timezoneMock.register(timezone as TimeZone)

    const date = instance.date(str)

    expect(date?.getFullYear()).toBe(2001)
    expect(date?.getDate()).toBe(1)
    expect(date?.getMonth()).toBe(0)

    timezoneMock.unregister()
  })

  describe('isAfterDay', () => {
    const dateUtils = new VuetifyDateAdapter({ locale: 'en-us' })

    it.each([
      [new Date('2024-01-02'), new Date('2024-01-01'), true],
      [new Date('2024-02-29'), new Date('2024-02-28'), true],
      [new Date('2024-01-01'), new Date('2024-01-01'), false],
      [new Date('2024-01-01'), new Date('2024-01-02'), false],
    ])('returns %s when comparing %s and %s', (date, comparing, expected) => {
      expect(dateUtils.isAfterDay(date, comparing)).toBe(expected)
    })
  })

  describe('getPreviousMonth', () => {
    const dateUtils = new VuetifyDateAdapter({ locale: 'en-us' })

    it.each([
      [new Date('2024-03-15T00:00'), new Date('2024-02-01T00:00')],
      [new Date('2024-01-01T00:00'), new Date('2023-12-01T00:00')],
      [new Date('2025-01-31T00:00'), new Date('2024-12-01T00:00')],
      [new Date('2024-02-29T00:00'), new Date('2024-01-01T00:00')],
      [new Date('2023-03-01T00:00'), new Date('2023-02-01T00:00')],
    ])('returns first day of the previous month for %s', (date, expected) => {
      expect(dateUtils.getPreviousMonth(date)).toEqual(expected)
    })
  })

  describe('isSameYear', () => {
    const dateUtils = new VuetifyDateAdapter({ locale: 'en-us' })

    it.each([
      [new Date('2024-01-01T00:00'), new Date('2024-12-31T00:00'), true],
      [new Date('2024-06-15T00:00'), new Date('2024-11-20T00:00'), true],
      [new Date('2023-01-01T00:00'), new Date('2024-01-01T00:00'), false],
      [new Date('2024-12-31T00:00'), new Date('2025-01-01T00:00'), false],
      [new Date('2024-07-07T00:00'), new Date('2023-07-07T00:00'), false],
    ])('compares year for %s and %s', (date1, date2, expected) => {
      expect(dateUtils.isSameYear(date1, date2)).toBe(expected)
    })
  })

  describe('getDiff', () => {
    const dateUtils = new VuetifyDateAdapter({ locale: 'en-us' })

    it.each([
      [new Date('2024-03-31T00:00'), new Date('2024-01-01T00:00'), 0],
      [new Date('2024-04-01T00:00'), new Date('2024-01-01T00:00'), 1],
      [new Date('2024-10-01T00:00'), new Date('2024-01-01T00:00'), 3],
      [new Date('2025-01-01T00:00'), new Date('2024-01-01T00:00'), 4],
      [new Date('2024-01-01T00:00'), new Date('2025-01-01T00:00'), -4],
      [new Date('2024-01-01T00:00'), new Date('2024-03-01T00:00'), 0],
    ])('counts quarters between %s and %s', (date, comparing, expected) => {
      expect(dateUtils.getDiff(date, comparing, 'quarters')).toBe(expected)
    })
  })

  it('returns correct start of week', () => {
    let instance = new VuetifyDateAdapter({ locale: 'en-US' })

    let date = instance.startOfWeek(new Date(2024, 3, 10, 12, 0, 0))

    expect(date?.getFullYear()).toBe(2024)
    expect(date?.getMonth()).toBe(3)
    expect(date?.getDate()).toBe(7)
    expect(date?.getDay()).toBe(0)

    instance = new VuetifyDateAdapter({ locale: 'sv-SE' })

    date = instance.startOfWeek(new Date(2024, 3, 10, 12, 0, 0))

    expect(date?.getFullYear()).toBe(2024)
    expect(date?.getMonth()).toBe(3)
    expect(date?.getDate()).toBe(8)
    expect(date?.getDay()).toBe(1)
  })

  it('returns correct end of week', () => {
    let instance = new VuetifyDateAdapter({ locale: 'en-US' })

    let date = instance.endOfWeek(new Date(2024, 3, 10, 12, 0, 0))

    expect(date?.getFullYear()).toBe(2024)
    expect(date?.getMonth()).toBe(3)
    expect(date?.getDate()).toBe(13)
    expect(date?.getDay()).toBe(6)

    instance = new VuetifyDateAdapter({ locale: 'sv-SE' })

    date = instance.endOfWeek(new Date(2024, 3, 10, 12, 0, 0))

    expect(date?.getFullYear()).toBe(2024)
    expect(date?.getMonth()).toBe(3)
    expect(date?.getDate()).toBe(14)
    expect(date?.getDay()).toBe(0)
  })
})
