export interface MaskToken {
  pattern: RegExp
  convert?: (char: string) => string
}

export interface MaskSegment {
  size: number
  key?: string
  pattern?: RegExp
  convert?: (char: string) => string
  min?: number
  max?: number | ((parts: Record<string, string>) => number)
  pad?: boolean
}

export interface MaskEditResult {
  value: string
  caret: number
}

export interface MaskEngine {
  readonly template: string
  format: (value: string, unformatted?: boolean) => string
  unformat: (text: string) => string
  isDelimiter: (text: string, index: number) => boolean
  isComplete: (text: string) => boolean
  hint: (text: string) => string
  insert: (value: string, start: number, end: number, text: string) => MaskEditResult
  erase: (value: string, start: number, end: number, forward: boolean) => MaskEditResult
}

export type MaskPattern = string | readonly (string | MaskSegment)[] | MaskEngine

export interface MaskOptions {
  mask: MaskPattern | ((value: string) => MaskPattern)
  tokens?: Record<string, MaskToken>
  slot?: string
}

export interface MaskContext extends Omit<MaskEngine, 'template'> {
  resolve: (value: string) => MaskEngine
}

export {}
