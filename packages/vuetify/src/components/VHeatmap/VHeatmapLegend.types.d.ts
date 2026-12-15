// Types
import type { ColorScale } from '@/components/VHeatmap/colorScale.types'
import type { VuetifyComponent } from '@/util/defineComponent.types'

export interface VHeatmapLegendProps {
  activeBuckets: number[]
  cellSize?: string | number | (string | number)[]
  labels?: string[]
  rounded?: string | number
  thresholds?: ColorScale
}

type VHeatmapLegendDefaultKeys =
  | 'cellSize'
  | 'labels'
  | 'thresholds'

export type VHeatmapLegendEmits = {
  'click:threshold': (index: number) => true
}

export declare const VHeatmapLegend: VuetifyComponent<
  VHeatmapLegendProps,
  VHeatmapLegendDefaultKeys,
  VHeatmapLegendEmits,
  null
>
export type VHeatmapLegend = InstanceType<typeof VHeatmapLegend>

export {}
