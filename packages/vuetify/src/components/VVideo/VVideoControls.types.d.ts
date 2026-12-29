// Types
import type { Ref } from 'vue'
import type { VIconBtnEmits, VIconBtnProps } from '@/components/VIconBtn/VIconBtn.types'
import type { VMediaProgressBarChapter } from '@/components/VMediaProgressBar/VMediaProgressBar.types'
import type { VMediaVolumeOptions, VMediaVolumeSlider } from '@/components/VMediaVolume/VMediaVolume.types'
import type { Density } from '@/composables/density.types'
import type { MediaSeekStep, MediaSeekTarget } from '@/composables/media.types'
import type { VuetifyComponent, WithListeners } from '@/util/defineComponent.types'

export type VVideoAction =
  | 'play' | 'progress' | 'time' | 'elapsed' | 'remaining' | 'volume' | 'fullscreen'
  | 'prepend' | 'append' | '-' | (string & {})

export type VVideoControlsSlots = {
  [key: `action.${string}`]: VVideoControlsActionsSlot
  default: VVideoControlsActionsSlot
  play: VVideoControlsPropsSlot
  progress: VVideoControlsPropsSlot
  time: VVideoControlsActionsSlot
  'time.elapsed': VVideoControlsActionsSlot
  'time.remaining': VVideoControlsActionsSlot
  'time.total': VVideoControlsActionsSlot
  prepend: VVideoControlsActionsSlot
  append: VVideoControlsActionsSlot
}

export type VVideoControlsActionsSlot = {
  play: () => void
  pause: () => void
  seek: (target: MediaSeekTarget) => void
  skipTo: (percent: number) => void
  volume: Ref<number>
  muted: boolean
  playing: boolean
  progress: number
  currentTime: { elapsed: string, remaining: string, total: string }
  duration: number
  toggleMuted: () => void
  fullscreen: boolean
  toggleFullscreen: () => void
  pictureInPicture: boolean
  togglePictureInPicture: () => void
  labels: Record<string, string>
}

export type VVideoControlsPropsSlot = VVideoControlsActionsSlot & {
  props: Record<string, unknown>
}

export interface VVideoControlsProps {
  actions?: string | readonly (VVideoAction | readonly VVideoAction[])[]
  backgroundColor?: string
  bgColor?: string
  buffer?: number
  chapters?: readonly VMediaProgressBarChapter[]
  color?: string
  density?: Density
  detached?: boolean
  duration?: number
  elevation?: string | number
  floating?: boolean
  fullscreen?: boolean
  gap?: string | number | readonly [string | number, string | number]
  hideFullscreen?: boolean
  hidePlay?: boolean
  hideProgressBar?: boolean
  hideThumb?: boolean
  hideVolume?: boolean
  hoverElevation?: string | number
  muted?: boolean
  pictureInPicture?: boolean
  pills?: boolean
  playing?: boolean
  playProps?: WithListeners<VIconBtnProps, VIconBtnEmits>
  progress?: number
  progressColor?: string
  progressVariant?: 'default' | 'pill' | 'wavy'
  rounded?: string | number | boolean
  seekStep?: MediaSeekStep
  splitTime?: boolean
  theme?: string
  tile?: boolean
  trackColor?: string
  variant?: 'default' | 'hidden' | 'tube' | 'mini'
  volume?: string | number
  volumeProps?: VMediaVolumeOptions
  volumeSlider?: VMediaVolumeSlider
}

type VVideoControlsDefaultKeys =
  | 'buffer'
  | 'chapters'
  | 'density'
  | 'detached'
  | 'duration'
  | 'floating'
  | 'fullscreen'
  | 'hideFullscreen'
  | 'hidePlay'
  | 'hideProgressBar'
  | 'hideThumb'
  | 'hideVolume'
  | 'muted'
  | 'pictureInPicture'
  | 'pills'
  | 'playing'
  | 'progress'
  | 'rounded'
  | 'seekStep'
  | 'splitTime'
  | 'tile'
  | 'variant'
  | 'volume'
  | 'volumeSlider'

export type VVideoControlsEmits = {
  'update:playing': (value: boolean) => true
  'update:progress': (value: number) => true
  'update:volume': (value: number) => true
  'update:muted': (value: boolean) => true
  'click:fullscreen': () => true
  'click:pictureInPicture': () => true
}

export declare const VVideoControls: VuetifyComponent<
  VVideoControlsProps,
  VVideoControlsDefaultKeys,
  VVideoControlsEmits,
  VVideoControlsSlots,
  { toggleMuted: () => void }
>
export type VVideoControls = InstanceType<typeof VVideoControls>

export {}
