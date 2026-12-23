// Utilities
import DateFnsAdapter from '@date-io/date-fns'
import DayjsAdapter from '@date-io/dayjs'
import LuxonAdapter from '@date-io/luxon'
import MomentAdapter from '@date-io/moment'
import { cy, enUS, sv } from 'date-fns/locale'
import { assertType } from 'vitest'
import { shallowRef } from 'vue'
import { StringDateAdapter } from '../adapters/string'
import { VuetifyDateAdapter } from '../adapters/vuetify'
import { createDate, daysDiff } from '../date'

// Types
import type { IUtils } from '@date-io/core/IUtils'
import type { DateOptions } from '../date'
import type { DateAdapter } from '../DateAdapter'
import type { LocaleInstance } from '@/composables/locale'

describe('date', () => {
  it('types', () => {
    // Cannot define properties that don't exist in date-io
    assertType<DateAdapter>({} as IUtils<Date, string>)
    // @ts-expect-error Can implement a subset of date-io
    assertType<IUtils<Date, string>>({} as DateAdapter)
  })
})

describe('VuetifyDateAdapter', () => {
  it('should have the correct days in a month', () => {
    const adapter = new VuetifyDateAdapter({ locale: 'en-US' })

    expect(adapter.getWeek(new Date('2023-10-10'))).toBe(41)
  })

  it('should correctly calculate weeks between years', () => {
    const adapter = new VuetifyDateAdapter({ locale: 'en-US' })

    expect(adapter.getWeek(new Date('2024-12-28'))).toBe(52)
    expect(adapter.getWeek(new Date('2024-12-29'))).toBe(1)
    expect(adapter.getWeek(new Date('2024-12-30'))).toBe(1)
    expect(adapter.getWeek(new Date('2024-12-31'))).toBe(1)
    expect(adapter.getWeek(new Date('2025-01-01'))).toBe(1)
    expect(adapter.getWeek(new Date('2025-01-02'))).toBe(1)
    expect(adapter.getWeek(new Date('2025-01-03'))).toBe(1)
    expect(adapter.getWeek(new Date('2025-01-04'))).toBe(1)
    expect(adapter.getWeek(new Date('2025-01-05'))).toBe(2)
  })

  it('should correctly calculate when year starts with a full week', () => {
    const adapter1 = new VuetifyDateAdapter({ locale: 'en-US' }) // first day = 7 | minimal days = 1

    expect(adapter1.getWeek(new Date('2022-12-25'))).toBe(53)
    expect(adapter1.getWeek(new Date('2022-12-31'))).toBe(53)
    expect(adapter1.getWeek(new Date('2023-01-01'))).toBe(1)
    expect(adapter1.getWeek(new Date('2023-01-07'))).toBe(1)

    const adapter2 = new VuetifyDateAdapter({ locale: 'pt' }) // first day = 7 | minimal days = 4

    expect(adapter2.getWeek(new Date('2022-12-25'))).toBe(52)
    expect(adapter2.getWeek(new Date('2022-12-31'))).toBe(52)
    expect(adapter2.getWeek(new Date('2023-01-01'))).toBe(1)
    expect(adapter2.getWeek(new Date('2023-01-07'))).toBe(1)
  })

  it('should adjust for start of a week', () => {
    const adapter = new VuetifyDateAdapter({ locale: 'en-US' }) // first day = 7 | minimal days = 1

    expect(adapter.getWeek(new Date('2028-12-25'), 1)).toBe(53)
    expect(adapter.getWeek(new Date('2028-12-31'), 1)).toBe(53)
    expect(adapter.getWeek(new Date('2029-01-01'), 1)).toBe(1)
    expect(adapter.getWeek(new Date('2029-01-07'), 1)).toBe(1)

    const adapter2 = new VuetifyDateAdapter({ locale: 'pt-PT' }) // first day = 7 | minimal days = 4

    expect(adapter2.getWeek(new Date('2024-12-28'), 1)).toBe(52)
    expect(adapter2.getWeek(new Date('2024-12-29'), 1)).toBe(52)
    expect(adapter2.getWeek(new Date('2024-12-30'), 1)).toBe(1)
    expect(adapter2.getWeek(new Date('2024-12-31'), 1)).toBe(1)
    expect(adapter2.getWeek(new Date('2025-01-01'), 1)).toBe(1)
    expect(adapter2.getWeek(new Date('2025-01-02'), 1)).toBe(1)
    expect(adapter2.getWeek(new Date('2025-01-03'), 1)).toBe(1)
    expect(adapter2.getWeek(new Date('2025-01-04'), 1)).toBe(1)
    expect(adapter2.getWeek(new Date('2025-01-05'), 1)).toBe(1)
    expect(adapter2.getWeek(new Date('2025-01-06'), 1)).toBe(2)
    expect(adapter2.getWeek(new Date('2025-01-07'), 1)).toBe(2)

    expect(adapter2.getWeek(new Date('2028-12-25'), 1)).toBe(52)
    expect(adapter2.getWeek(new Date('2028-12-31'), 1)).toBe(52)
    expect(adapter2.getWeek(new Date('2029-01-01'), 1)).toBe(1)
    expect(adapter2.getWeek(new Date('2029-01-07'), 1)).toBe(1)

    const adapter3 = new VuetifyDateAdapter({ locale: 'pl-PL' })
    expect(adapter3.getWeek(new Date('2024-12-29'), 1)).toBe(52)
  })

  it('should adjust fallback to week start from locale', () => {
    const adapter1 = new VuetifyDateAdapter({ locale: 'en-US' })
    expect(adapter1.getWeek(new Date('2025-01-04'))).toBe(1) // saturday
    expect(adapter1.getWeek(new Date('2025-01-05'))).toBe(2) // sunday

    const adapter2 = new VuetifyDateAdapter({ locale: 'fr' })
    expect(adapter2.getWeek(new Date('2025-01-05'))).toBe(1) // sunday
    expect(adapter2.getWeek(new Date('2025-01-06'))).toBe(2) // monday
  })

  describe('week numbers with time zone', () => {
    beforeAll(() => vi.stubEnv('TZ', 'America/Los_Angeles'))
    afterAll(() => vi.unstubAllEnvs())

    it('should calculate weeks correctly near ST/DST transition', () => {
      const adapter = new VuetifyDateAdapter({ locale: 'en-US' })
      expect(adapter.getWeek(adapter.parseISO('2025-03-15'))).toBe(11)
      expect(adapter.getWeek(adapter.parseISO('2025-03-16'))).toBe(12)
      expect(adapter.getWeek(adapter.parseISO('2025-03-17'))).toBe(12)
    })

    it('should calculate weeks correctly near DST/ST transition', () => {
      const adapter = new VuetifyDateAdapter({ locale: 'en-US' })
      expect(adapter.getWeek(adapter.parseISO('2025-11-01'))).toBe(44)
      expect(adapter.getWeek(adapter.parseISO('2025-11-02'))).toBe(45)
      expect(adapter.getWeek(adapter.parseISO('2025-11-03'))).toBe(45)
    })
  })

  describe('week numbers with first-day-of-week', () => {
    it('should calculate weeks correctly when adapting for UK', () => {
      const adapterUS = new VuetifyDateAdapter({ locale: 'en-US' })
      const adapterGB = new VuetifyDateAdapter({ locale: 'en-GB' })
      expect(adapterUS.getWeek(adapterUS.parseISO('2025-03-16'))).toBe(12)
      expect(adapterGB.getWeek(adapterGB.parseISO('2025-03-16'))).toBe(11)
      expect(adapterUS.getWeek(adapterUS.parseISO('2025-03-16'), 1, 4)).toBe(11)
    })
  })
})

describe('StringDateAdapter', () => {
  it('should have the correct days in a month', () => {
    const adapter = new StringDateAdapter({ locale: 'en-US' })

    expect(adapter.getWeek('2023-10-10')).toBe(41)
  })

  it('should correctly calculate weeks between years', () => {
    const adapter = new StringDateAdapter({ locale: 'en-US' })

    expect(adapter.getWeek('2024-12-28')).toBe(52)
    expect(adapter.getWeek('2024-12-29')).toBe(1)
    expect(adapter.getWeek('2024-12-30')).toBe(1)
    expect(adapter.getWeek('2024-12-31')).toBe(1)
    expect(adapter.getWeek('2025-01-01')).toBe(1)
    expect(adapter.getWeek('2025-01-02')).toBe(1)
    expect(adapter.getWeek('2025-01-03')).toBe(1)
    expect(adapter.getWeek('2025-01-04')).toBe(1)
    expect(adapter.getWeek('2025-01-05')).toBe(2)
  })

  it('should correctly calculate when year starts with a full week', () => {
    const adapter1 = new StringDateAdapter({ locale: 'en-US' }) // first day = 7 | minimal days = 1

    expect(adapter1.getWeek('2022-12-25')).toBe(53)
    expect(adapter1.getWeek('2022-12-31')).toBe(53)
    expect(adapter1.getWeek('2023-01-01')).toBe(1)
    expect(adapter1.getWeek('2023-01-07')).toBe(1)

    const adapter2 = new StringDateAdapter({ locale: 'pt' }) // first day = 7 | minimal days = 4

    expect(adapter2.getWeek('2022-12-25')).toBe(52)
    expect(adapter2.getWeek('2022-12-31')).toBe(52)
    expect(adapter2.getWeek('2023-01-01')).toBe(1)
    expect(adapter2.getWeek('2023-01-07')).toBe(1)
  })

  it('should adjust for start of a week', () => {
    const adapter = new StringDateAdapter({ locale: 'en-US' }) // first day = 7 | minimal days = 1

    expect(adapter.getWeek('2028-12-25', 1)).toBe(53)
    expect(adapter.getWeek('2028-12-31', 1)).toBe(53)
    expect(adapter.getWeek('2029-01-01', 1)).toBe(1)
    expect(adapter.getWeek('2029-01-07', 1)).toBe(1)

    const adapter2 = new StringDateAdapter({ locale: 'pt-PT' }) // first day = 7 | minimal days = 4

    expect(adapter2.getWeek('2024-12-28', 1)).toBe(52)
    expect(adapter2.getWeek('2024-12-29', 1)).toBe(52)
    expect(adapter2.getWeek('2024-12-30', 1)).toBe(1)
    expect(adapter2.getWeek('2024-12-31', 1)).toBe(1)
    expect(adapter2.getWeek('2025-01-01', 1)).toBe(1)
    expect(adapter2.getWeek('2025-01-02', 1)).toBe(1)
    expect(adapter2.getWeek('2025-01-03', 1)).toBe(1)
    expect(adapter2.getWeek('2025-01-04', 1)).toBe(1)
    expect(adapter2.getWeek('2025-01-05', 1)).toBe(1)
    expect(adapter2.getWeek('2025-01-06', 1)).toBe(2)
    expect(adapter2.getWeek('2025-01-07', 1)).toBe(2)

    expect(adapter2.getWeek('2028-12-25', 1)).toBe(52)
    expect(adapter2.getWeek('2028-12-31', 1)).toBe(52)
    expect(adapter2.getWeek('2029-01-01', 1)).toBe(1)
    expect(adapter2.getWeek('2029-01-07', 1)).toBe(1)

    const adapter3 = new StringDateAdapter({ locale: 'pl-PL' })
    expect(adapter3.getWeek('2024-12-29', 1)).toBe(52)
  })

  it('should adjust fallback to week start from locale', () => {
    const adapter1 = new StringDateAdapter({ locale: 'en-US' })
    expect(adapter1.getWeek('2025-01-04')).toBe(1) // saturday
    expect(adapter1.getWeek('2025-01-05')).toBe(2) // sunday

    const adapter2 = new StringDateAdapter({ locale: 'fr' })
    expect(adapter2.getWeek('2025-01-05')).toBe(1) // sunday
    expect(adapter2.getWeek('2025-01-06')).toBe(2) // monday
  })

  describe.each(['Europe/Warsaw', 'America/New_York'])('diff in %s', timeZone => {
    beforeAll(() => vi.stubEnv('TZ', timeZone))
    afterAll(() => vi.unstubAllEnvs())

    it.each([
      ['2025-06-12', '2025-06-10', 'days', 2],
      ['2025-03-10', '2025-03-08', 'days', 2], // US spring forward
      ['2025-11-03', '2025-11-01', 'days', 2], // US fall back
      ['2025-03-31', '2025-03-29', 'days', 2], // EU spring forward
      ['2025-10-27', '2025-10-25', 'days', 2], // EU fall back
      ['2025-06-17', '2025-06-10', 'weeks', 1],
      ['2025-03-15', '2025-03-08', 'weeks', 1],
      ['2025-11-08', '2025-11-01', 'weeks', 1],
      ['2025-04-05', '2025-03-29', 'weeks', 1],
      ['2025-11-01', '2025-10-25', 'weeks', 1],
      ['2025-07-01', '2025-06-01', 'months', 1],
      ['2025-04-01', '2025-03-01', 'months', 1],
      ['2025-12-01', '2025-11-01', 'months', 1],
      ['2026-01-01', '2025-12-01', 'months', 1],
    ])('%s - %s in %s', (date, comparing, unit, expected) => {
      const adapter = new StringDateAdapter({ locale: 'en-US' })
      expect(adapter.getDiff(date, comparing, unit as string)).toBe(expected)
    })
  })
})

describe('createDate', () => {
  it('should use common month names, Latin digits and Saturday as first day for bare ar', () => {
    const { instance } = createDate(undefined, { current: shallowRef('ar') } as LocaleInstance)
    const july = new Date(2026, 6, 15)

    expect(instance.format(july, 'month')).toBe('يوليو')
    expect(instance.format(july, 'dayOfMonth')).toBe('15')
    expect(instance.toJsDate(instance.startOfWeek(july)).getDay()).toBe(6)
  })

  it('should apply firstDayOfWeek and weekdayFormat for date-io adapters', () => {
    const { instance } = createDate({ adapter: DateFnsAdapter, locale: { en: enUS } }, { current: shallowRef('en') } as LocaleInstance)
    const march = new Date(2025, 2, 15)

    expect(instance.toJsDate(instance.startOfWeek(march, 1)).getDay()).toBe(1)
    expect(instance.getWeekArray(march, 1).map(week => instance.format(week[0], 'keyboardDate'))).toEqual([
      '02/24/2025', '03/03/2025', '03/10/2025', '03/17/2025', '03/24/2025', '03/31/2025',
    ])
    expect(instance.getWeekdays(1, 'short')).toEqual(['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'])
    expect(instance.getWeekdays(1)[0]).toBe(instance.getWeekdays()[1])
  })

  it.each([
    ['date-fns', DateFnsAdapter, enUS],
    ['dayjs', DayjsAdapter, 'en'],
    ['luxon', LuxonAdapter, 'en-US'],
    ['moment', MomentAdapter, 'en'],
  ])('should apply firstDayOfWeek and firstDayOfYear to week numbers with %s', (_, adapter, en) => {
    const { instance } = createDate({ adapter, locale: { en } } as DateOptions, { current: shallowRef('en') } as LocaleInstance)

    expect(instance.getWeek(instance.date('2028-12-31'), 1)).toBe(53)
    expect(instance.getWeek(instance.date('2029-01-01'), 1)).toBe(1)
    expect(instance.getWeek(instance.date('2025-03-16'), 1, 4)).toBe(11)
    expect(instance.getWeek(instance.date('2026-01-01'), 0, 6)).toBe(1)
    expect(instance.getWeek(instance.date('2026-01-03'), 0, 3)).toBe(53)
  })

  it.each([
    ['mapped', sv],
    ['maximized', cy],
  ])('should resolve region of bare %s locale codes for week numbers', (_, locale) => {
    const { instance } = createDate({ adapter: DateFnsAdapter, locale: { en: locale } }, { current: shallowRef('en') } as LocaleInstance)

    expect(instance.getWeek(instance.date('2027-01-01'), 1)).toBe(53)
  })

  it('should use adapter time zone for weekdays and week numbers', () => {
    const { instance } = createDate({ adapter: LuxonAdapter, locale: { en: 'en-US' } }, { current: shallowRef('en') } as LocaleInstance)
    const inKiritimati = (iso: string) => (instance.date(iso) as { setZone: (zone: string) => unknown }).setZone('Pacific/Kiritimati')

    expect(instance.toISO(instance.startOfWeek(inKiritimati('2026-10-26T00:00:00+14:00'), 1))).toMatch(/^2026-10-26/)
    expect(instance.getWeek(inKiritimati('2029-01-01T00:00:00+14:00'), 1)).toBe(1)
  })
})

describe('daysDiff', () => {
  beforeAll(() => vi.stubEnv('TZ', 'America/New_York'))
  afterAll(() => vi.unstubAllEnvs())

  it.each([
    VuetifyDateAdapter,
    StringDateAdapter,
    DateFnsAdapter,
    DayjsAdapter,
    LuxonAdapter,
    MomentAdapter,
  ])('should count calendar days with %o', adapter => {
    const { instance } = createDate({ adapter } as DateOptions, { current: shallowRef('en') } as LocaleInstance)
    const range = (from: string, to: string) => {
      return daysDiff(instance, instance.startOfDay(instance.date(from)), instance.endOfDay(instance.date(to)))
    }

    expect(range('2025-06-10', '2025-06-10')).toBe(0)
    expect(range('2025-03-08', '2025-03-10')).toBe(2)
    expect(range('2025-11-01', '2025-11-03')).toBe(2)
  })
})
