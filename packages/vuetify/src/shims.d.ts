/* eslint-disable local/sort-imports */

import 'vue/jsx'
import type { UnwrapNestedRefs as ShimUnwrapNestedRefs, VNodeChild as ShimVNodeChild } from 'vue'

// These already exist in scope in the final bundle
// @skip-build
import type {
  DateInstance,
  DefaultsInstance,
  DisplayInstance,
  IconOptions,
  LocaleInstance,
  RtlInstance,
  ThemeInstance,
} from './framework'

declare global {
  namespace JSX {
    interface ElementChildrenAttribute {
      $children: {}
    }
  }
}

declare module 'vue' {
  interface Vuetify {
    defaults: DefaultsInstance
    display: ShimUnwrapNestedRefs<DisplayInstance>
    theme: ShimUnwrapNestedRefs<ThemeInstance>
    icons: IconOptions
    locale: ShimUnwrapNestedRefs<LocaleInstance & RtlInstance>
    date: DateInstance
  }

  export interface ComponentCustomProperties {
    $vuetify: Vuetify
  }
  export interface HTMLAttributes {
    $children?: ShimVNodeChild
  }
  export interface SVGAttributes {
    $children?: ShimVNodeChild
  }
  export interface GlobalComponents {
    // @generate-components
  }
  export interface GlobalDirectives {
    // @generate-directives
  }
}
