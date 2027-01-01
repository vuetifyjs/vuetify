// Utilities
import { isString } from '@/util'

// Types
import type { MaskEditResult, MaskEngine, MaskToken } from './mask.types'

const delimiters = /[-!$%^&*()_+|~=`{}[\]:";'<>?,./\\ ]/

const tokens: Record<string, MaskToken> = {
  '#': { pattern: /[0-9]/ },
  A: { pattern: /[A-Z]/i, convert: v => v.toUpperCase() },
  a: { pattern: /[a-z]/i, convert: v => v.toLowerCase() },
  N: { pattern: /[0-9A-Z]/i, convert: v => v.toUpperCase() },
  n: { pattern: /[0-9a-z]/i, convert: v => v.toLowerCase() },
  X: { pattern: delimiters },
}

export function createTokenMask (mask: string, custom: Record<string, MaskToken> = {}, slot = '_'): MaskEngine {
  const all: Record<string, MaskToken> = { ...tokens, ...custom }

  // one entry per character on screen, an escaped mask character takes two in the mask but one here
  const parts: { token?: string, char: string }[] = []
  for (let i = 0; i < mask.length; i++) {
    if (mask[i] === '\\') parts.push({ char: mask[++i] })
    else if (mask[i] in all) parts.push({ token: mask[i], char: slot })
    else parts.push({ char: mask[i] })
  }

  const template = parts.map(part => part.char).join('')
  const slots = parts.flatMap((part, i) => part.token ? [i] : [])
  const prefix = parts.slice(0, slots[0]).map(part => part.char)
    .filter(char => slots.some(i => accepts(parts[i].token!, char)))
    .join('')

  function isToken (char: string) {
    return char in all
  }

  function accepts (token: string, char: string | undefined) {
    return isString(char) && char !== slot && isToken(token) && all[token].pattern.test(char)
  }

  function convert (token: string, char: string) {
    return all[token].convert?.(char) ?? char
  }

  function serialize (cells: string[]) {
    const last = cells.findLastIndex((_, index) => isFilled(cells, index))
    if (last < 0) return ''

    let end = last + 1
    while (end < parts.length && !parts[end].token) end++

    return cells.slice(0, end).join('')
  }

  function fits (chars: string[]) {
    return chars.length <= slots.length &&
      chars.every((char, i) => char === slot || accepts(parts[slots[i]].token!, char))
  }

  function format (value: string, unformatted = false) {
    const text = value.trim().replace(/\s+/g, ' ')

    if (mask.length === 0 || text.length === 0) return text

    // the mask's own digits would swallow the same ones in the value, e.g. 333 for +39 ###
    if (unformatted && fits([...text])) {
      const cells = toCells('')
      for (const [i, char] of [...text].entries()) {
        cells[slots[i]] = convert(parts[slots[i]].token!, char)
      }
      return serialize(cells)
    }

    let textIndex = 0
    let maskIndex = 0
    let result = ''
    let gaps = false

    while (maskIndex < mask.length) {
      const maskChar = mask[maskIndex]
      const textChar = text[textIndex]

      if (maskChar === '\\') {
        result += mask[maskIndex + 1]
        maskIndex += 2
        continue
      }

      if (!isToken(maskChar)) {
        result += maskChar
        if (textChar === maskChar) textIndex++
      } else if (textChar === slot) {
        result += slot
        gaps = true
        textIndex++
      } else if (accepts(maskChar, textChar)) {
        result += convert(maskChar, textChar)
        textIndex++
      } else if (textIndex < text.length) {
        textIndex++
        continue
      } else {
        break
      }

      maskIndex++
    }

    return gaps ? serialize([...result]) : result
  }

  function delimiterMap (text: string) {
    const result = Array(text.length).fill(true)

    let textIndex = 0
    let maskIndex = 0

    while (textIndex < text.length) {
      const maskChar = mask[maskIndex]
      const textChar = text[textIndex]

      if (!isString(maskChar)) {
        result[textIndex++] = false
        continue
      }

      if (maskChar === '\\') {
        if (textChar === mask[maskIndex + 1]) textIndex++
        maskIndex += 2
        continue
      }

      if ((textChar === slot && isToken(maskChar)) || accepts(maskChar, textChar)) {
        result[textIndex++] = false
        maskIndex++
        continue
      }

      if (maskChar !== textChar) {
        while (maskIndex < mask.length && !accepts(mask[maskIndex++], textChar));
        continue
      }

      textIndex++
      maskIndex++
    }

    return result
  }

  function unformat (text: string) {
    const map = delimiterMap(text)
    return [...text].filter((_, i) => !map[i]).join('')
  }

  function isDelimiter (text: string, index: number) {
    return !!delimiterMap(text)[index]
  }

  function isComplete (text: string) {
    if (!text) return false

    const masked = format(text, true)
    return masked.length === template.length && !masked.includes(slot) && unformat(text) === unformat(masked)
  }

  function hint (text: string) {
    return template.slice(text.length)
  }

  function toCells (value: string) {
    return parts.map((part, i) => value[i] ?? part.char)
  }

  function isFilled (cells: string[], index: number) {
    return !!parts[index].token && cells[index] !== slot
  }

  function blank (cells: string[], start: number, end: number) {
    for (let i = start; i < end; i++) {
      if (parts[i]?.token) cells[i] = slot
    }
  }

  // typing into a taken slot pushes what follows into the nearest gap, without one it overwrites
  function shift (cells: string[], index: number) {
    const slots: number[] = []
    for (let i = index; i < parts.length; i++) {
      if (!parts[i].token) continue
      slots.push(i)
      if (cells[i] === slot) break
    }

    const target = slots.at(-1)!
    if (slots.length < 2 || cells[target] !== slot) return
    const blocked = slots.slice(1).some((to, i) => !accepts(parts[to].token!, cells[slots[i]]))
    if (blocked) return

    for (let i = slots.length - 1; i > 0; i--) {
      cells[slots[i]] = cells[slots[i - 1]]
    }
  }

  function insert (value: string, start: number, end: number, text: string): MaskEditResult {
    const cells = toCells(value)
    const chars = [...text].filter(char => slots.some(i => accepts(parts[i].token!, char)))
    const typed = chars.join('')
    // for +39 ### a lone 3 can still become the 39, but 333 cannot
    const isLocal = !prefix.startsWith(typed) &&
      (!typed.startsWith(prefix) || (chars.length === slots.length && fits(chars)))
    let caret = isLocal ? Math.max(start, slots[0]) : start
    let moved = false

    blank(cells, start, end)

    for (const char of text) {
      let at = caret
      let matched = false

      while (at < parts.length && !parts[at].token) {
        matched = char === parts[at++].char
        if (matched) break
      }

      if (matched) {
        caret = at
        moved = true
        continue
      }

      if (at >= parts.length || !accepts(parts[at].token!, char)) continue

      if (isFilled(cells, at)) shift(cells, at)

      cells[at] = convert(parts[at].token!, char)
      caret = at + 1
      moved = true
    }

    if (!moved) return { value, caret: start }

    while (caret < parts.length && !parts[caret].token) caret++

    const result = serialize(cells)

    return {
      value: result,
      caret: Math.min(caret, result.length),
    }
  }

  function erase (value: string, start: number, end: number, forward: boolean): MaskEditResult {
    const cells = toCells(value)
    let caret = start

    if (start !== end) {
      blank(cells, start, end)
    } else if (forward) {
      const index = cells.findIndex((_, i) => i >= start && isFilled(cells, i))
      if (index === -1) return { value, caret }
      cells[index] = slot
    } else {
      const index = parts.findLastIndex((part, i) => i < start && part.token)
      if (index === -1) return { value, caret }
      cells[index] = slot
      caret = index
    }

    const result = serialize(cells)

    return {
      value: result,
      caret: Math.min(caret, result.length),
    }
  }

  return {
    template,
    format,
    unformat,
    isDelimiter,
    isComplete,
    hint,
    insert,
    erase,
  }
}
