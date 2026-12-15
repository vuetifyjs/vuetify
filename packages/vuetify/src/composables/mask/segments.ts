// Utilities
import { isFunction, isString } from '@/util'

// Types
import type { MaskEditResult, MaskEngine, MaskSegment } from './mask.types'

type Parts = Record<string, string>

interface Segment {
  key: string
  pattern?: RegExp
  convert?: (char: string) => string
  size: number
  min: number
  max: number
  limit?: (parts: Parts) => number
  pad: boolean
}

interface Section {
  segment: Segment
  separator: string
}

interface Masked {
  value: string
  caret: number
  width: number
  gaps: boolean
  complete: boolean
}

type Test = (char: string | undefined) => boolean

function read (segment: Segment, text: string, start: number, tail: boolean, parts: Parts, content: Test) {
  const limit = Math.min(segment.max, segment.limit?.(parts) ?? segment.max)
  let index = start
  let digits = ''
  let filled = false

  while (index < text.length && !filled && (segment.pattern ?? /\d/).test(text[index])) {
    if (!segment.pattern && Number(digits + text[index]) > limit) {
      digits = String(limit).padStart(digits.length + 1, '0')
      index++
      filled = true
      break
    }

    digits += segment.convert?.(text[index]) ?? text[index]
    index++

    if (segment.min && !Number(digits)) digits = '0'

    filled = digits.length === segment.size
  }

  const end = index

  // only the last segment swallows what follows, elsewhere a second separator means an empty one
  if (tail) {
    while (index < text.length && !content(text[index])) index++
  } else if (index < text.length && !content(text[index])) {
    index++
  }

  // a segment with no room left for another digit is closed, e.g. 4 is April
  filled ||= !segment.pattern && !!digits && Number(digits) * 10 > limit

  return { digits, index, end, filled, closed: index > end }
}

// a segment cannot be left holding less than its minimum, e.g. a month is never 00
function close (segment: Segment, digits: string, left: boolean) {
  if (segment.pattern) return digits

  const value = String(Math.max(Number(digits), left ? segment.min : 0))
  return segment.pad ? value.padStart(segment.size, '0') : value
}

// a segment read before the one that narrows it is capped afterwards, e.g. 31.04 is April 30th
function cap (value: string, parts: Parts, limited: { segment: Segment, at: number }[]) {
  let result = value

  for (const { segment, at } of limited) {
    const digits = parts[segment.key]
    const limit = segment.limit!(parts)

    if (Number(digits) <= limit) continue

    const capped = String(limit).padStart(digits.length, '0')

    parts[segment.key] = capped
    result = result.slice(0, at) + capped + result.slice(at + digits.length)
  }

  return result
}

function measure (sections: Section[], text: string, caret: number, content: Test): Masked {
  let index = 0
  let result = ''
  let gaps = false
  let resultCaret = -1
  let width = 0
  let base = 0
  let pending = ''
  let complete = true

  const parts: Parts = {}
  const limited: { segment: Segment, at: number }[] = []

  for (const [i, { segment, separator: next }] of sections.entries()) {
    const tail = i === sections.length - 1
    const separator = tail ? '' : next
    const start = index
    const section = read(segment, text, index, tail, parts, content)
    let digits = section.digits

    index = section.index

    const typed = digits.length
    const editing = caret >= start && caret <= section.end
    const holds = editing || (caret >= start && caret < index)

    if (!digits) {
      // a hole only ends the value when nothing comes after it
      if (tail || !section.closed) complete = false
      if (!section.closed) break

      if (holds && resultCaret === -1) {
        resultCaret = result.length + pending.length
      }

      // an empty segment keeps its place as long as a later one still holds digits
      pending += separator
      base += segment.size + separator.length
      continue
    }

    // a separator closes a segment only once the caret has moved on
    const done = section.filled || typed === segment.size || (section.closed && !editing)

    if (typed < segment.size && done) {
      digits = close(segment, digits, caret >= section.end)
    }

    if (pending) gaps = true

    parts[segment.key] = digits
    result += pending + digits
    pending = ''

    if (segment.limit) limited.push({ segment, at: result.length - digits.length })

    width = base + digits.length

    if (holds && resultCaret === -1) {
      resultCaret = caret >= start + typed && done
        ? result.length + separator.length
        : result.length - typed + Math.min(caret - start, typed)
    }

    if (typed < segment.size && !section.filled && !section.closed) {
      // an unpadded last segment is whole at any length, e.g. the 1 in 10.0.0.1
      complete &&= tail && !segment.pad
      break
    }

    base += segment.size + separator.length
    result += separator

    if (separator) width = base
  }

  result = cap(result, parts, limited)

  return {
    value: result,
    caret: resultCaret === -1 ? result.length : resultCaret,
    width,
    gaps,
    complete,
  }
}

// segments have a fixed width, so typing inside one overwrites instead of shifting
function overtype (text: string, start: number, typed: string, content: Test, accepted: Test) {
  const chars = [...text]
  let caret = start
  let wrote = -1

  function isContent (index: number) {
    return content(chars[index])
  }

  for (const char of typed) {
    while (caret < chars.length && !isContent(caret)) caret++

    if (!accepted(char)) {
      // a typed separator jumps to the next segment, from the start of one it has nothing to close
      if (caret && isContent(caret - 1)) {
        while (caret < chars.length && isContent(caret)) caret++
      }
    } else if (caret < chars.length) {
      chars[caret] = char
      wrote = caret++
    }
  }

  while (caret < chars.length && !isContent(caret)) caret++

  return { value: chars.join(''), caret, wrote }
}

function sectionAt (text: string, at: number, content: Test) {
  let start = at
  let end = at

  while (start && content(text[start - 1])) start--
  while (end < text.length && content(text[end])) end++

  return { start, end }
}

// deleting takes out digits but leaves the separators, so the segments keep their place
function remove (value: string, start: number, count: number, after: boolean, content: Test): MaskEditResult {
  const cut = value.slice(start, start + count)
  const tail = value.slice(start + count)
  const kept = [...tail].some(content)
    ? [...cut].filter(char => !content(char)).join('')
    : ''
  const result = value.slice(0, start) + kept + tail

  return {
    value: [...result].some(content) ? result : '',
    // a separator that survived the delete is stepped over instead of removed
    caret: after ? start + kept.length : start,
  }
}

export function createSegmentMask (items: readonly (string | MaskSegment)[], slot = '_'): MaskEngine {
  const sections: Section[] = []

  for (const [index, item] of items.entries()) {
    if (isString(item)) {
      const last = sections.at(-1)
      if (last && !last.separator) last.separator = item
      continue
    }

    const { size, key = String(index), pattern, convert, min = 0, max, pad = true } = item
    const top = 10 ** size - 1

    sections.push({
      segment: {
        key,
        pattern,
        convert,
        size,
        min,
        max: isFunction(max) ? top : Math.min(max ?? top, top),
        limit: isFunction(max) ? max : undefined,
        pad,
      },
      separator: '',
    })
  }

  const separators = sections.map(section => section.separator).join('')

  function content (char: string | undefined) {
    return !!char && !separators.includes(char)
  }

  function accepted (char: string | undefined) {
    return !!char && sections.some(({ segment }) => (segment.pattern ?? /\d/).test(char))
  }

  function clean (text: string) {
    return [...text.trimStart()].filter(char => separators.includes(char) || accepted(char)).join('')
  }

  const template = sections
    .map(({ segment, separator }, i) => {
      const last = i === sections.length - 1
      return slot.repeat(segment.size) + (last ? '' : separator)
    })
    .join('')

  function mask (input: string, caret = -1) {
    const before = caret === -1 ? -1 : clean(input.slice(0, caret)).length

    return measure(sections, clean(input), before, content)
  }

  function format (value: string) {
    return mask(value).value
  }

  function isDelimiter (text: string, index: number) {
    return !content(text[index])
  }

  function isComplete (text: string) {
    const masked = mask(text)
    return !!text && masked.complete && !masked.gaps
  }

  // the rest of the format after what is on screen, which may lack padding the mask already added
  function hint (text: string) {
    const masked = mask(text)
    let at = 0

    function digitsLeft (value: string, from: number) {
      let end = from
      while (content(value[end])) end++
      return end - from
    }

    let seen = 0

    while (at < masked.value.length && seen < text.length) {
      if (masked.value[at] === text[seen]) {
        at++
        seen++
      } else if (digitsLeft(masked.value, at) > digitsLeft(text, seen)) {
        at++
      } else {
        return ''
      }
    }

    let left = masked.value.slice(at) + template.slice(masked.width)

    for (const char of text.slice(seen)) {
      const next = left.indexOf(char)
      if (next === -1) return ''
      left = left.slice(next + 1)
    }

    return left
  }

  function type (value: string, caret: number, char: string): MaskEditResult {
    const masked = mask(value)
    // a value the mask would rewrite has no segments to overwrite, and one that can still take a digit is edited by inserting
    const inside = caret !== value.length &&
      (!masked.gaps || content(value[caret])) &&
      masked.value === value &&
      mask(value + '0').value !== value + '0'

    if (inside) {
      const { value: overtyped, caret: at, wrote } = overtype(value, caret, char, content, accepted)
      // the mask has the last word on the segments the overwrite made invalid, e.g. February 31st
      const next = mask(overtyped, at)

      if (wrote === -1 || next.value.length !== overtyped.length || next.value[wrote] === overtyped[wrote]) {
        return next
      }

      // a segment that cannot hold what was typed into it starts over with it, e.g. 9 over a 12 is September
      const { start, end } = sectionAt(overtyped, wrote, content)

      return mask(overtyped.slice(0, start) + overtyped[wrote] + overtyped.slice(end), start + 1)
    }

    function count (text: string) {
      return [...text].filter(content).length
    }

    function place (at: number) {
      return mask(value.slice(0, at) + char + value.slice(at), at + char.length)
    }

    const placed = place(caret)

    // two separators in a row hold an empty segment, what the segment behind it cannot take goes inside
    const empty = caret + 1 < value.length && !content(value[caret]) && !content(value[caret + 1])

    return masked.gaps && empty && count(placed.value) <= count(value)
      ? place(caret + 1)
      : placed
  }

  function insert (value: string, start: number, end: number, text: string): MaskEditResult {
    if (start === end) {
      return type(value, start, text)
    }

    // a substitution empties the segments it covers first, then takes the characters one at a time
    let state = remove(value, start, end - start, false, content)
    for (const char of text) state = type(state.value, state.caret, char)

    return state
  }

  function erase (value: string, start: number, end: number, forward: boolean): MaskEditResult {
    if (start !== end) {
      return remove(value, start, end - start, false, content)
    }

    if (forward) {
      return start < value.length
        ? remove(value, start, 1, true, content)
        : { value, caret: start }
    }

    return start
      ? remove(value, start - 1, 1, false, content)
      : { value, caret: start }
  }

  return {
    template,
    format,
    unformat: format, // only for segmented mask to avoid 112 being same ambiguous result for 1/12 and 11/2
    isDelimiter,
    isComplete,
    hint,
    insert,
    erase,
  }
}
