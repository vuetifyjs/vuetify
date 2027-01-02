// Composables
import { createMask, remask, useMask } from '../mask'

// Types
import type { MaskOptions, MaskProps, MaskSegment } from '../mask'

describe('mask', () => {
  it.each([
    [{ mask: '(#', modelValue: '5' }, '(5'],
    [{ mask: '(#', modelValue: '(' }, '('],
    [{ mask: '(###) #', modelValue: '4567' }, '(456) 7'],
    [{ mask: '#### - #### - #### - ####', modelValue: '444444444' }, '4444 - 4444 - 4'],
    [{ mask: 'A## - ####', modelValue: 'A314444' }, 'A31 - 4444'],
    [{ mask: '## - ##', modelValue: '55' }, '55 - '],
    [{ mask: '## - ##', modelValue: '' }, ''],
    [{ mask: 'Aa', modelValue: 'aa' }, 'Aa'],
    [{ mask: 'aa', modelValue: 'AA' }, 'aa'],
    [{ mask: 'Aa', modelValue: 'A1' }, 'A'],
    [{ mask: 'NnNnNn', modelValue: '12abAB' }, '12AbAb'],
    [{ mask: '#a', modelValue: 'a' }, ''],
    [{ mask: '#)', modelValue: '1' }, '1)'],
    [{ mask: '(###)!!', modelValue: '123' }, '(123)!!'],
    [{ mask: '##.##', modelValue: '1234' }, '12.34'],
    [{ mask: '#', modelValue: null }, ''],
    [{ mask: '\\#(###)', modelValue: '123' }, '#(123)'],
    [{ mask: '\\####', modelValue: '1' }, '#1'],
    [{ mask: '+38(###)', modelValue: '43' }, '+38(43'],
    [{ mask: '+39 ### ### ####', modelValue: '3331234567' }, '+39 333 123 4567'],
    [{ mask: '+39 ### ### ####', modelValue: '+39 333 123 4567' }, '+39 333 123 4567'],
    [{ mask: '+39 ### ### ####', modelValue: '393331234567' }, '+39 333 123 4567'],
    [{ mask: '##/##/20##', modelValue: '010220' }, '01/02/2020'],
  ])('mask %#', (props, expected) => {
    const { mask } = useMask(props as MaskProps)
    expect(mask(props.modelValue)).toEqual(expected)
  })

  it.each([
    [{ mask: '(#) (#)', modelValue: ' 5   6 ' }, '(5) (6)'],
  ])('should trim spaces', (props, expected) => {
    const { mask } = useMask(props as MaskProps)
    expect(mask(props.modelValue)).toEqual(expected)
  })

  it.each([
    [{ mask: '(#', modelValue: '(5' }, '5'],
    [{ mask: '####', modelValue: '1111' }, '1111'],
    [{ mask: '(###)#', modelValue: '(123)4' }, '1234'],
    [{ mask: '(###) #)', modelValue: '(456) 7)' }, '4567'],
    [{ mask: '#### - #### - #', modelValue: '4444 - 4444 - 4' }, '444444444'],
    [{ mask: 'NNN - ####', modelValue: 'A31 - 4444' }, 'A314444'],
    [{ mask: '\\#(###)', modelValue: '#(123)' }, '123'],
    [{ mask: '\\#(###)', modelValue: '123' }, '123'],
    [{ mask: '\\####', modelValue: '#(123)' }, '(123)'],
    [{ mask: '\\####', modelValue: '#1' }, '1'],
    [{ mask: '#-#', modelValue: '2-23' }, '223'],
    [{ mask: '+38(###)', modelValue: '+38(43' }, '43'],
    [{ mask: '+38(###)', modelValue: '43' }, '43'],
    [{ mask: '', modelValue: null }, null],
    [{ mask: '', modelValue: 'abc' }, 'abc'],
  ])('unmask %#', (props, expected) => {
    const { unmask } = useMask(props as MaskProps)
    expect(unmask(props.modelValue)).toEqual(expected)
  })

  describe('The test method', () => {
    it.each([
      [{ mask: '####', text: '1234' }, true],
      [{ mask: '####', text: '123' }, true],
      [{ mask: '####', text: '12345' }, false],
      [{ mask: '##/##/####', text: '12/34/5678' }, true],
      [{ mask: '##/##/####', text: '12345678' }, true],
      [{ mask: '##/##/####', text: '12/34/567' }, true],
      [{ mask: '##/##/####', text: '123456789' }, false],
      [{ mask: '(###) ###-####', text: '(123) 456-7890' }, true],
      [{ mask: '(###) ###-####', text: '1234567890' }, true],
      [{ mask: '(###) ###-####', text: '(123) 456-789' }, true],
      [{ mask: 'A##', text: 'A12' }, true],
      [{ mask: 'A##', text: 'a12' }, false],
      [{ mask: 'A##', text: 'A1' }, true],
      [{ mask: '', text: '' }, false],
      [{ mask: '', text: 'abc' }, true],
    ])('should check if the text is valid for the mask', (props, expected) => {
      const { isValid } = useMask(props as MaskProps)
      expect(isValid(props.text)).toEqual(expected)
    })

    it.each([
      [{ mask: '####', text: '1234' }, true],
      [{ mask: '####', text: '123' }, false],
      [{ mask: '####', text: '12345' }, false],
      [{ mask: '##/##/####', text: '12/34/5678' }, true],
      [{ mask: '##/##/####', text: '12345678' }, true],
      [{ mask: '##/##/####', text: '12/34/567' }, false],
      [{ mask: '##/##/####', text: '123456789' }, false],
      [{ mask: '(###) ###-####', text: '(123) 456-7890' }, true],
      [{ mask: '(###) ###-####', text: '1234567890' }, true],
      [{ mask: '(###) ###-####', text: '(123) 456-789' }, false],
      [{ mask: '+39 ### ### ####', text: '3331234567' }, true],
      [{ mask: '+39 ### ### ####', text: '+39 333 123 456' }, false],
      [{ mask: 'A##', text: 'A12' }, true],
      [{ mask: 'A##', text: 'a12' }, false],
      [{ mask: 'A##', text: 'A1' }, false],
      [{ mask: '', text: '' }, false],
      [{ mask: '', text: 'abc' }, false],
    ])('should check if the text is complete for the mask', (props, expected) => {
      const { isComplete } = useMask(props as MaskProps)
      expect(isComplete(props.text)).toEqual(expected)
    })

    it('should handle null and undefined text', () => {
      const { isValid } = useMask({ mask: '####' })
      expect(isValid('')).toBe(false)
      expect(isValid(null as any)).toBe(false)
      expect(isValid(undefined as any)).toBe(false)
    })
  })
})

// one | is the caret, two mark a selection
function parse (text: string) {
  const start = text.indexOf('|')
  const last = text.lastIndexOf('|')
  return { value: text.replaceAll('|', ''), start, end: last === start ? start : last - 1 }
}

function show ({ value, caret }: { value: string, caret: number }) {
  return value.slice(0, caret) + '|' + value.slice(caret)
}

function type (mask: MaskOptions['mask'], keys: string) {
  const engine = createMask({ mask })
  let state = { value: '', caret: 0 }
  for (const key of keys) state = engine.insert(state.value, state.caret, state.caret, key)
  return show(state)
}

function insert (mask: MaskOptions['mask'], from: string, text: string) {
  const { value, start, end } = parse(from)
  return show(createMask({ mask }).insert(value, start, end, text))
}

function erase (mask: MaskOptions['mask'], from: string, key: string) {
  const { value, start, end } = parse(from)
  return show(createMask({ mask }).erase(value, start, end, key === 'Delete'))
}

const octet: MaskSegment = { size: 3, max: 255, pad: false }
const ip = [octet, '.', octet, '.', octet, '.', octet]
const month: MaskSegment = { key: 'm', size: 2, min: 1, max: 12 }
const day: MaskSegment = {
  key: 'd',
  size: 2,
  min: 1,
  max: parts => new Date(parts.y?.length === 4 ? Number(parts.y) : 2000, Number(parts.m || 1), 0).getDate(),
}
const year: MaskSegment = { key: 'y', size: 4 }
const date = [month, '/', day, '/', year]
const time = [{ size: 2, max: 23 }, ':', { size: 2, max: 59 }]
const postcode = [
  { size: 4, pattern: /[a-z0-9]/i, convert: (char: string) => char.toUpperCase() },
  ' ',
  { size: 3, pattern: /[a-z0-9]/i, convert: (char: string) => char.toUpperCase() },
]

function taxId (value: string) {
  return value.length > 11 ? '##.###.###/####-##' : '###.###.###-##'
}

function card (value: string) {
  return /^3[47]/.test(value) ? '#### ###### #####' : '#### #### #### ####'
}

describe('createMask', () => {
  describe('tokens', () => {
    it.each([
      { mask: '(###) ###-####', from: '|', text: '5551234567', to: '(555) 123-4567|' },
      { mask: '(###) ###-####', from: '|', text: '(555) 123-4567', to: '(555) 123-4567|' },
      { mask: '(###) ###-####', from: '|', text: '+1 (555) 123-4567', to: '(155) 512-3456|' },
      { mask: '(###) ###-####', from: '(555) |', text: ')', to: '(555) |' },
      { mask: '(###) ###-####', from: '(555) |_23-4567', text: '1', to: '(555) 1|23-4567' },
      { mask: '(###) ###-####', from: '(555) 1|34-56', text: '2', to: '(555) 12|3-456' },
      { mask: '(###) ###-####', from: '(555) 1|2_-4567', text: '9', to: '(555) 19|2-4567' },
      { mask: '(###) ###-####', from: '(555) 1|23-4567', text: '9', to: '(555) 19|3-4567' },
      { mask: '(###) ###-####', from: '(555|) 123-4567', text: '9', to: '(555) 9|23-4567' },
      { mask: '(###) ###-####', from: '(555) |123|-4567', text: '9', to: '(555) 9|__-4567' },
      { mask: '+1 (###) ###-####', from: '|', text: '+1 555 123 4567', to: '+1 (555) 123-4567|' },
      { mask: '+1 (###) ###-####', from: '|', text: '5551234567', to: '+1 (555) 123-4567|' },
      { mask: '+48 ### ### ###', from: '|', text: '0048 600 123 456', to: '+48 004 860 012|' },
      { mask: '+48 ### ### ###', from: '|', text: '48 360 00 00', to: '+48 483 600 000|' },
      { mask: '+39 ### ### ####', from: '|', text: '333 123 4567', to: '+39 333 123 4567|' },
      { mask: '+39 ### ### ####', from: '|', text: '39 333 123 4567', to: '+39 333 123 4567|' },
      { mask: '+39 ### ### ####', from: '|', text: '33', to: '+39 33|' },
      { mask: '+39 ### ### ####', from: '|', text: '393', to: '+39 3|' },
      { mask: '## #### ####', from: '|61| 1090 1014', text: '7', to: '7|_ 1090 1014' },
      { mask: '## #### ####', from: '6|_ 1090 1014', text: '1', to: '61 |1090 1014' },
      { mask: '#### #### #### ####', from: '1111 |2222| 3333 4444', text: '99', to: '1111 99|__ 3333 4444' },
      { mask: '#### #### #### ####', from: '|1111 2222 3333 4444|', text: '4111-1111-1111-1111', to: '4111 1111 1111 1111|' },
      { mask: 'AAA-###', from: 'A|C_-123', text: 'b', to: 'AB|C-123' },
      { mask: 'AAA-###', from: 'AB|', text: '1', to: 'AB|' },
    ])('should turn $from into $to when typing $text into $mask', ({ mask, from, text, to }) => {
      expect(insert(mask, from, text)).toBe(to)
    })

    it.each([
      { mask: '(###) ###-####', from: '(555) 1|23-4567', key: 'Backspace', to: '(555) |_23-4567' },
      { mask: '(###) ###-####', from: '(555) 1|23-4567', key: 'Delete', to: '(555) 1|_3-4567' },
      { mask: '(###) ###-####', from: '(555) |123-4567', key: 'Backspace', to: '(55|_) 123-4567' },
      { mask: '(###) ###-####', from: '(555) 123-4|', key: 'Backspace', to: '(555) 123-|' },
      { mask: '(###) ###-####', from: '(555) |123|-4567', key: 'Backspace', to: '(555) |___-4567' },
      { mask: '(###) ###-####', from: '(555) |123-4567|', key: 'Delete', to: '(555) |' },
      { mask: '(###) ###-####', from: '|(555) 123-4567', key: 'Backspace', to: '|(555) 123-4567' },
      { mask: '(###) ###-####', from: '(5|', key: 'Backspace', to: '|' },
      { mask: '##/##', from: '1|2/26', key: 'Backspace', to: '|_2/26' },
    ])('should turn $from into $to on $key with $mask', ({ mask, from, key, to }) => {
      expect(erase(mask, from, key)).toBe(to)
    })

    it.each([
      { mask: '##/##', value: '_226', masked: '_2/26' },
      { mask: '##/##', value: '12__', masked: '12/' },
      { mask: '#X#', value: '1_1', masked: '1_1' },
    ])('should keep the gaps of $value in place', ({ mask, value, masked }) => {
      const { format, unformat } = createMask({ mask })
      expect(format(value)).toBe(masked)
      expect(unformat(masked)).toBe(value.replace(/_+$/, ''))
    })

    it.each([
      { mask: '+39 ### ### ####', masked: '+39 333 123 4567' },
      { mask: '+7 (###) ###-##-##', masked: '+7 (701) 234-56-78' },
      { mask: '1##-1##', masked: '111-121' },
      { mask: '20##', masked: '2020' },
    ])('should get $masked back from its unformatted value', ({ mask, masked }) => {
      const { format, unformat } = createMask({ mask })
      expect(format(unformat(masked), true)).toBe(masked)
    })

    it.each([
      { mask: '(###) ###-####', slot: undefined, template: '(___) ___-____' },
      { mask: String.raw`\####`, slot: undefined, template: '#___' },
      { mask: '## ####', slot: '*', template: '** ****' },
    ])('should spell $mask as $template', ({ mask, slot, template }) => {
      expect(createMask({ mask, slot }).resolve('').template).toBe(template)
    })

    it.each([
      { mask: '##/##', value: '12/26', complete: true },
      { mask: '##/##', value: '_2/26', complete: false },
      { mask: '##/##', value: '12/2', complete: false },
      { mask: String.raw`\####`, value: '#123', complete: true },
    ])('should tell $value is complete for $mask: $complete', ({ mask, value, complete }) => {
      expect(createMask({ mask }).isComplete(value)).toBe(complete)
    })

    it('should take custom tokens and a custom slot', () => {
      const mask = createMask({
        mask: 'LL-##',
        tokens: { L: { pattern: /[a-z]/i, convert: v => v.toUpperCase() } },
        slot: '*',
      })
      expect(mask.format('ab12')).toBe('AB-12')
      expect(mask.erase('AB-12', 0, 1, true)).toEqual({ value: '*B-12', caret: 0 })
    })
  })

  describe('segments', () => {
    it.each([
      { mask: ip, keys: '192.168.1.1', to: '192.168.1.1|' },
      { mask: ip, keys: '10.0.0.1', to: '10.0.0.1|' },
      { mask: ip, keys: '3', to: '3|' },
      { mask: ip, keys: '300', to: '30.0|' },
      { mask: ip, keys: '259', to: '255.|' },
      { mask: date, keys: '4', to: '04/|' },
      { mask: date, keys: '12312024', to: '12/31/2024|' },
      { mask: date, keys: '1/2/2024', to: '01/02/2024|' },
      { mask: date, keys: '0230', to: '02/03/0|' },
      { mask: time, keys: '2965', to: '23:06|' },
      { mask: postcode, keys: 'm1 1ae', to: 'M1 1AE|' },
      { mask: postcode, keys: 'sw1a 1aa', to: 'SW1A 1AA|' },
      { mask: postcode, keys: 'cr2 6xh', to: 'CR2 6XH|' },
    ])('should type $keys into $to', ({ mask, keys, to }) => {
      expect(type(mask, keys)).toBe(to)
    })

    it.each([
      { mask: date, from: '12/31/|2024', text: '9', to: '12/31/9|024' },
      { mask: date, from: '|12/31/2024', text: '9', to: '09/|30/2024' },
      { mask: date, from: '|12/31|/2024', text: '0', to: '0|//2024' },
    ])('should turn $from into $to when typing $text', ({ mask, from, text, to }) => {
      expect(insert(mask, from, text)).toBe(to)
    })

    it.each([
      { mask: ip, from: '10.0.0.1|', key: 'Backspace', to: '10.0.0.|' },
      { mask: ip, from: '10.|0.0.1', key: 'Backspace', to: '10|.0.0.1' },
      { mask: ip, from: '1|0.0.0.1', key: 'Delete', to: '1|.0.0.1' },
      { mask: ip, from: '|10.0|.0.1', key: 'Backspace', to: '|..0.1' },
      { mask: postcode, from: 'SW1A| 1AA', key: 'Backspace', to: 'SW1| 1AA' },
    ])('should turn $from into $to on $key', ({ mask, from, key, to }) => {
      expect(erase(mask, from, key)).toBe(to)
    })

    it.each([
      { mask: ip, value: '10.0.0.1', complete: true },
      { mask: ip, value: '10.0.0', complete: false },
      { mask: ip, value: '10..0.1', complete: false },
      { mask: date, value: '12/31/2024', complete: true },
      { mask: date, value: '12/31/202', complete: false },
      { mask: postcode, value: 'M1 1AE', complete: true },
      { mask: postcode, value: 'M1 1A', complete: false },
    ])('should tell $value is complete: $complete', ({ mask, value, complete }) => {
      expect(createMask({ mask }).isComplete(value)).toBe(complete)
    })

    it.each([
      { mask: ip, value: '', hint: '___.___.___.___' },
      { mask: ip, value: '10.', hint: '___.___.___' },
      { mask: date, value: '12/3', hint: '_/____' },
    ])('should hint $hint after $value', ({ mask, value, hint }) => {
      expect(createMask({ mask }).hint(value)).toBe(hint)
    })
  })

  describe('function', () => {
    it.each([
      { mask: taxId, keys: '12345678901', to: '123.456.789-01|' },
      { mask: taxId, keys: '12345678000195', to: '12.345.678/0001-95|' },
      { mask: card, keys: '378282246310005', to: '3782 822463 10005|' },
      { mask: card, keys: '4111111111111111', to: '4111 1111 1111 1111|' },
    ])('should type $keys into $to', ({ mask, keys, to }) => {
      expect(type(mask, keys)).toBe(to)
    })

    it.each([
      { mask: card, from: '|3782 822463 10005|', text: '4111 1111 1111 1111', to: '4111 1111 1111 1111|' },
      { mask: card, from: '|3|782 822463 10005', text: '4', to: '4|782 8224 6310 005' },
      { mask: taxId, from: '123.456.789-0|', text: 'a', to: '123.456.789-0|' },
    ])('should turn $from into $to when typing $text', ({ mask, from, text, to }) => {
      expect(insert(mask, from, text)).toBe(to)
    })

    it('should go back to the shorter mask', () => {
      expect(erase(taxId, '12.345.678/9012|', 'Backspace')).toBe('123.456.789-01|')
    })

    it('should format a stored value with the mask it picks', () => {
      expect(createMask({ mask: taxId }).format('12345678000195')).toBe('12.345.678/0001-95')
    })
  })

  describe('engine', () => {
    it('should use a custom engine as given', () => {
      const engine = createMask({ mask: '##' }).resolve('')
      const mask = createMask({ mask: { ...engine, template: 'custom' } })
      expect(mask.resolve('').template).toBe('custom')
      expect(mask.format('123')).toBe('12')
    })
  })

  describe('remask', () => {
    it.each([
      { from: '###.###.###-##', to: '##.###.###/####-##', value: '123.456.789-01|', moved: '12.345.678/901|' },
      { from: '###.###.###-##', to: '##.###.###/####-##', value: '123.|456.789-01', moved: '12.3|45.678/901' },
      { from: '##.###.###/####-##', to: '###.###.###-##', value: '12.__5.678/901|', moved: '12_._56.789-01|' },
      { from: '### ### ####', to: '#### ####', value: '123 4|56 7890', moved: '1234| 5678' },
    ])('should move $value from $from to $to', ({ from, to, value, moved }) => {
      const { value: text, start } = parse(value)
      const previous = createMask({ mask: from }).resolve('')
      const next = createMask({ mask: to }).resolve('')
      expect(show(remask(previous, next, text, start))).toBe(moved)
    })
  })
})
