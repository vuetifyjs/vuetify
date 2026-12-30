// Utilities
import timezoneMock from 'timezone-mock'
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

  describe('addMonths', () => {
    const dateUtils = new VuetifyDateAdapter({ locale: 'en-us' })

    it.each([
      [new Date('2024-03-07T17:06'), 3, new Date('2024-06-07T17:06')],
      [new Date('2024-11-15T00:00'), 2, new Date('2025-01-15T00:00')],
      [new Date('2024-02-15T00:00'), -3, new Date('2023-11-15T00:00')],
      [new Date('2024-05-31T00:00'), 0, new Date('2024-05-31T00:00')],
    ])('keeps the day and time of %s when adding %s months', (date, amount, expected) => {
      expect(dateUtils.addMonths(date, amount)).toEqual(expected)
    })

    it.each([
      [new Date('2024-01-31T00:00'), 1, new Date('2024-02-29T00:00')],
      [new Date('2025-01-31T00:00'), 1, new Date('2025-02-28T00:00')],
      [new Date('2024-12-31T00:00'), -1, new Date('2024-11-30T00:00')],
      [new Date('2024-01-31T00:00'), -2, new Date('2023-11-30T00:00')],
    ])('uses the last day of a shorter month for %s and %s months', (date, amount, expected) => {
      expect(dateUtils.addMonths(date, amount)).toEqual(expected)
    })
  })

  describe('setMonth', () => {
    const dateUtils = new VuetifyDateAdapter({ locale: 'en-us' })

    it.each([
      [new Date('2024-03-07T17:06'), 5, new Date('2024-06-07T17:06')],
      [new Date('2024-01-31T00:00'), 1, new Date('2024-02-29T00:00')],
      [new Date('2025-01-31T00:00'), 1, new Date('2025-02-28T00:00')],
      [new Date('2023-07-31T00:00'), 8, new Date('2023-09-30T00:00')],
    ])('stays in the requested month for %s and month %s', (date, month, expected) => {
      expect(dateUtils.setMonth(date, month)).toEqual(expected)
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
