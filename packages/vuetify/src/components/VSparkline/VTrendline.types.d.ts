// Types
import type { SparklineAnimationConfig, SparklineItem, SparklineTooltipConfig } from '@/components/VSparkline/util/line.types'
import type { VuetifyComponent } from '@/util/defineComponent.types'

export type VTrendlineSlots = {
  default: void
  label: { index: number, value: string }
  tooltip: { index: number, value: number }
}

export interface VTrendlineProps {
  animation?: boolean | SparklineAnimationConfig
  autoDraw?: boolean | 'once'
  autoDrawDuration?: string | number
  autoDrawEasing?: string
  color?: string
  fill?: boolean
  gradient?: string[]
  gradientDirection?: 'top' | 'left' | 'right' | 'bottom'
  height?: string | number
  id?: string
  inset?: boolean
  interactive?: boolean
  itemValue?: string
  labels?: (string | SparklineItem)[]
  labelSize?: string | number
  lineWidth?: string | number
  markerSize?: string | number
  markerStroke?: string
  max?: string | number
  min?: string | number
  modelValue?: SparklineItem[]
  padding?: string | number
  showLabels?: boolean
  showMarkers?: boolean
  smooth?: string | number | boolean
  smoothMode?: 'default' | 'monotone'
  tooltip?: boolean | SparklineTooltipConfig
  width?: string | number
}

type VTrendlineDefaultKeys =
  | 'animation'
  | 'autoDraw'
  | 'autoDrawEasing'
  | 'fill'
  | 'gradient'
  | 'gradientDirection'
  | 'height'
  | 'inset'
  | 'interactive'
  | 'itemValue'
  | 'labels'
  | 'labelSize'
  | 'lineWidth'
  | 'markerSize'
  | 'markerStroke'
  | 'modelValue'
  | 'padding'
  | 'showLabels'
  | 'showMarkers'
  | 'smoothMode'
  | 'tooltip'
  | 'width'

export type VTrendlineEmits = {
  'update:currentIndex': (_index: number | null) => true
}

export declare const VTrendline: VuetifyComponent<
  VTrendlineProps,
  VTrendlineDefaultKeys,
  VTrendlineEmits,
  VTrendlineSlots
>
export type VTrendline = InstanceType<typeof VTrendline>

export {}
