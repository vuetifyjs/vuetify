// Types
import type { IndentLinesVariant, IndentLineType } from './indentLines.types'

export type { IndentLineType, IndentLinesVariant }

export type IndentLinesOptions = {
  depth: number
  isLast: boolean
  isLastGroup: boolean
  leafLinks: boolean
  separateRoots: boolean
  parentIndentLines: IndentLineType[] | undefined
  variant: IndentLinesVariant | undefined
}

export type IndentLines = {
  leaf: IndentLineType[] | undefined
  node: IndentLineType[] | undefined
  children: IndentLineType[] | undefined
  footer: IndentLineType[] | undefined
}

export function getIndentLines ({
  depth,
  isLast,
  isLastGroup,
  leafLinks,
  separateRoots,
  parentIndentLines,
  variant,
}: IndentLinesOptions): IndentLines {
  const isLastLeaf = isLast && (!isLastGroup || separateRoots || depth > 1)

  if (!parentIndentLines || (!depth && isLastLeaf && variant !== 'simple')) {
    return { leaf: undefined, node: undefined, children: parentIndentLines, footer: ['none'] }
  }

  if (!depth) {
    let footerLine: IndentLineType = 'line'
    if (separateRoots) footerLine = 'none'
    return { leaf: undefined, node: undefined, children: parentIndentLines, footer: [...parentIndentLines, footerLine] }
  }

  if (variant === 'simple') {
    return {
      leaf: [...parentIndentLines, 'line'],
      node: [...parentIndentLines, 'line'],
      children: [...parentIndentLines, 'line'],
      footer: [...parentIndentLines, 'line', 'line'],
    }
  }

  let nodeLine: IndentLineType = 'leaf'
  let branchLine: IndentLineType = 'line'
  if (isLastLeaf) {
    nodeLine = 'last-leaf'
    branchLine = 'none'
  }

  const leaf: IndentLineType[] = [...parentIndentLines, nodeLine]
  if (leafLinks) leaf.push('leaf-link')

  return {
    leaf,
    node: [...parentIndentLines, nodeLine],
    children: [...parentIndentLines, branchLine],
    footer: [...parentIndentLines, branchLine],
  }
}
