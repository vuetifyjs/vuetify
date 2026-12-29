// Utilities
import { getIndentLines } from '../indentLines'

// Types
import type { IndentLinesOptions } from '../indentLines'

describe('getIndentLines', () => {
  function createOptions (overrides: Partial<IndentLinesOptions> = {}): IndentLinesOptions {
    return {
      depth: 1,
      isLast: false,
      isLastGroup: false,
      leafLinks: false,
      separateRoots: false,
      parentIndentLines: ['line'],
      variant: 'default',
      ...overrides,
    }
  }

  it('returns disabled indent lines when parentIndentLines is undefined', () => {
    expect(getIndentLines(createOptions({ parentIndentLines: undefined }))).toEqual({
      leaf: undefined,
      node: undefined,
      children: undefined,
      footer: ['none'],
    })
  })

  it('computes root-level footer lines across variant, isLast, isLastGroup, and separateRoots', () => {
    expect(getIndentLines(createOptions({ depth: 0, parentIndentLines: [] }))).toEqual({
      leaf: undefined,
      node: undefined,
      children: [],
      footer: ['line'],
    })

    expect(getIndentLines(createOptions({ depth: 0, parentIndentLines: [], separateRoots: true }))).toEqual({
      leaf: undefined,
      node: undefined,
      children: [],
      footer: ['none'],
    })

    expect(getIndentLines(createOptions({ depth: 0, parentIndentLines: [], isLast: true }))).toEqual({
      leaf: undefined,
      node: undefined,
      children: [],
      footer: ['none'],
    })

    expect(getIndentLines(createOptions({ depth: 0, parentIndentLines: [], isLast: true, isLastGroup: true }))).toEqual({
      leaf: undefined,
      node: undefined,
      children: [],
      footer: ['line'],
    })

    expect(getIndentLines(createOptions({
      depth: 0,
      parentIndentLines: [],
      isLast: true,
      isLastGroup: true,
      separateRoots: true,
    }))).toEqual({
      leaf: undefined,
      node: undefined,
      children: [],
      footer: ['none'],
    })

    expect(getIndentLines(createOptions({ depth: 0, parentIndentLines: [], isLast: true, variant: 'simple' }))).toEqual({
      leaf: undefined,
      node: undefined,
      children: [],
      footer: ['line'],
    })

    expect(getIndentLines(createOptions({
      depth: 0,
      parentIndentLines: [],
      isLast: true,
      variant: 'simple',
      separateRoots: true,
    }))).toEqual({
      leaf: undefined,
      node: undefined,
      children: [],
      footer: ['none'],
    })
  })

  it('computes simple variant indent lines for nested items with fresh arrays', () => {
    const result = getIndentLines(createOptions({ variant: 'simple', parentIndentLines: ['none'] }))

    expect(result).toEqual({
      leaf: ['none', 'line'],
      node: ['none', 'line'],
      children: ['none', 'line'],
      footer: ['none', 'line', 'line'],
    })
    expect(result.leaf).not.toBe(result.node)
    expect(result.node).not.toBe(result.children)
  })

  it('computes default variant indent lines for regular and last items', () => {
    const regular = getIndentLines(createOptions({ leafLinks: true }))
    expect(regular).toEqual({
      leaf: ['line', 'leaf', 'leaf-link'],
      node: ['line', 'leaf'],
      children: ['line', 'line'],
      footer: ['line', 'line'],
    })
    expect(regular.children).not.toBe(regular.footer)

    const lastAtDepth1InLastGroup = getIndentLines(createOptions({ depth: 1, isLast: true, isLastGroup: true }))
    expect(lastAtDepth1InLastGroup).toEqual({
      leaf: ['line', 'leaf'],
      node: ['line', 'leaf'],
      children: ['line', 'line'],
      footer: ['line', 'line'],
    })

    const lastAtDepth2InLastGroup = getIndentLines(createOptions({ depth: 2, isLast: true, isLastGroup: true, leafLinks: true }))
    expect(lastAtDepth2InLastGroup).toEqual({
      leaf: ['line', 'last-leaf', 'leaf-link'],
      node: ['line', 'last-leaf'],
      children: ['line', 'none'],
      footer: ['line', 'none'],
    })
    expect(lastAtDepth2InLastGroup.children).not.toBe(lastAtDepth2InLastGroup.footer)

    const lastWithoutLastGroup = getIndentLines(createOptions({ depth: 1, isLast: true }))
    expect(lastWithoutLastGroup).toEqual({
      leaf: ['line', 'last-leaf'],
      node: ['line', 'last-leaf'],
      children: ['line', 'none'],
      footer: ['line', 'none'],
    })
    expect(lastWithoutLastGroup.leaf).not.toBe(lastWithoutLastGroup.node)
  })
})
