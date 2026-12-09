// The surface of `@vuetify/v0` that core consumes, re-exported through `@/util`
// so call sites stay on the existing barrel. Grow this file as more of v0 is
// adopted into 4.x minors.

export {
  findMatchRanges,
  isArray,
  isBoolean,
  isElement,
  isFunction,
  isNaN,
  isNull,
  isNullOrUndefined,
  isNumber,
  isObject,
  isString,
  isSymbol,
  isThenable,
  isUndefined,
} from '@vuetify/v0/utilities'

export type { IgnoreAccents } from '@vuetify/v0/utilities'

export {
  createBreakpoints,
  createLocale as createV0Locale,
  createRtl as createV0Rtl,
  DragDropAdapter,
  KeyboardAdapter,
  PointerAdapter,
  useDragDrop,
  useRovingFocus,
} from '@vuetify/v0/composables'

export type { DragDropAdapterContext, DragDropContext } from '@vuetify/v0/composables'

// Kept under core's existing name — `range` shadows local variables in several
// components (VPagination, VRating, VSlider).
export { range as createRange } from '@vuetify/v0/utilities'
