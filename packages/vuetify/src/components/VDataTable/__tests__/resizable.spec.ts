// Utilities
import {
  clampColumnWidth,
  DEFAULT_MIN_COLUMN_WIDTH,
  isColumnResizableForState,
  isUtilityColumn,
  parseColumnWidth,
} from '../composables/resizable'

// Types
import type { InternalDataTableHeader } from '../types'

function createHeader (overrides: Partial<InternalDataTableHeader> = {}): InternalDataTableHeader {
  return {
    key: 'name',
    value: 'name',
    title: 'Name',
    sortable: true,
    ...overrides,
  }
}

describe('VDataTable resizable helpers', () => {
  describe('parseColumnWidth', () => {
    it('parses finite positive numbers and px strings', () => {
      expect(parseColumnWidth(120)).toBe(120)
      expect(parseColumnWidth('160')).toBe(160)
      expect(parseColumnWidth('180.5px')).toBe(180.5)
      expect(parseColumnWidth(' 200px ')).toBe(200)
    })

    it('rejects non-pixel, non-positive, and invalid values', () => {
      expect(parseColumnWidth(undefined)).toBeUndefined()
      expect(parseColumnWidth(0)).toBeUndefined()
      expect(parseColumnWidth(-20)).toBeUndefined()
      expect(parseColumnWidth(Number.NaN)).toBeUndefined()
      expect(parseColumnWidth(Number.POSITIVE_INFINITY)).toBeUndefined()
      expect(parseColumnWidth('25%')).toBeUndefined()
      expect(parseColumnWidth('auto')).toBeUndefined()
      expect(parseColumnWidth('10rem')).toBeUndefined()
      expect(parseColumnWidth('')).toBeUndefined()
    })
  })

  describe('clampColumnWidth', () => {
    it('uses the default minimum width when none is configured', () => {
      expect(clampColumnWidth(10, {})).toBe(DEFAULT_MIN_COLUMN_WIDTH)
      expect(clampColumnWidth(150.6, {})).toBe(151)
    })

    it('respects minWidth and maxWidth constraints', () => {
      expect(clampColumnWidth(60, { minWidth: 100, maxWidth: 300 })).toBe(100)
      expect(clampColumnWidth(400, { minWidth: 100, maxWidth: 300 })).toBe(300)
      expect(clampColumnWidth(220, { minWidth: '100px', maxWidth: '300px' })).toBe(220)
    })

    it('prefers minWidth when maxWidth is smaller than minWidth', () => {
      expect(clampColumnWidth(120, { minWidth: 200, maxWidth: 100 })).toBe(200)
    })
  })

  describe('isUtilityColumn', () => {
    it('identifies internal utility column keys', () => {
      expect(isUtilityColumn('data-table-select')).toBe(true)
      expect(isUtilityColumn('data-table-expand')).toBe(true)
      expect(isUtilityColumn('data-table-group')).toBe(true)
      expect(isUtilityColumn('name')).toBe(false)
      expect(isUtilityColumn(null)).toBe(false)
    })
  })

  describe('isColumnResizableForState', () => {
    it('returns false when resizing is disabled or key is missing', () => {
      expect(isColumnResizableForState(false, createHeader())).toBe(false)
      expect(isColumnResizableForState(true, createHeader({ key: null }))).toBe(false)
    })

    it('returns false for group headers spanning multiple columns', () => {
      expect(isColumnResizableForState(true, createHeader({ colspan: 2 }))).toBe(false)
    })

    it('respects explicit resizable flags and utility column defaults', () => {
      expect(isColumnResizableForState(true, createHeader())).toBe(true)
      expect(isColumnResizableForState(true, createHeader({ resizable: false }))).toBe(false)
      expect(isColumnResizableForState(true, createHeader({ key: 'data-table-select' }))).toBe(false)
      expect(isColumnResizableForState(true, createHeader({ key: 'data-table-select', resizable: true }))).toBe(true)
    })
  })
})
