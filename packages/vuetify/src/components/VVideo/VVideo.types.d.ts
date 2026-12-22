// Types
import type { AllowedComponentProps, ComponentInternalInstance, ShallowRef, StyleValue, TransitionProps } from 'vue'
import type { VIconBtnEmits, VIconBtnProps } from '@/components/VIconBtn/VIconBtn.types'
import type { VMediaProgressBarChapter } from '@/components/VMediaProgressBar/VMediaProgressBar.types'
import type { VMediaVolumeOptions, VMediaVolumeSlider } from '@/components/VMediaVolume/VMediaVolume.types'
import type { VVideoAction, VVideoControlsActionsSlot, VVideoControlsEmits, VVideoControlsProps, VVideoControlsPropsSlot } from '@/components/VVideo/VVideoControls.types'
import type { Density } from '@/composables/density.types'
import type { LoaderSlotProps } from '@/composables/loader.types'
import type { MediaSeekStep, MediaSeekTarget } from '@/composables/media.types'
import type { VuetifyComponent, WithListeners } from '@/util/defineComponent.types'

export type VVideoSlots = {
  [key: `action.${string}`]: VVideoControlsActionsSlot
  overlay: { controlsVisible: boolean }
  controls: VVideoControlsActionsSlot
  play: VVideoControlsPropsSlot
  progress: VVideoControlsPropsSlot
  time: VVideoControlsActionsSlot
  'time.elapsed': VVideoControlsActionsSlot
  'time.remaining': VVideoControlsActionsSlot
  'time.total': VVideoControlsActionsSlot
  prepend: VVideoControlsActionsSlot
  append: VVideoControlsActionsSlot
  loader: LoaderSlotProps
  sources: never
  error: { error?: MediaError | boolean }
}

export interface VVideoProps {
  actions?: string | readonly (VVideoAction | readonly VVideoAction[])[]
  aspectRatio?: string | number
  autoplay?: boolean
  backgroundColor?: string
  bgColor?: string
  chapters?: readonly VMediaProgressBarChapter[]
  class?: any
  color?: string
  controlsHideDelay?: number
  controlsProps?: WithListeners<VVideoControlsProps & AllowedComponentProps, VVideoControlsEmits>
  controlsTransition?: string | boolean | (TransitionProps & { component?: any }) | null
  controlsVariant?: 'default' | 'hidden' | 'tube' | 'mini'
  density?: Density
  detached?: boolean
  duration?: number
  eager?: boolean
  elevation?: string | number
  error?: boolean | MediaError
  floating?: boolean
  height?: string | number
  hideBuffer?: boolean
  hideControls?: boolean
  hideFullscreen?: boolean
  hideOverlay?: boolean
  hidePlay?: boolean
  hideProgressBar?: boolean
  hideThumb?: boolean
  hideVolume?: boolean
  hoverElevation?: string | number
  image?: string
  maxHeight?: string | number
  maxWidth?: string | number
  minHeight?: string | number
  minWidth?: string | number
  muted?: boolean
  noFullscreen?: boolean
  pills?: boolean
  playing?: boolean
  playProps?: WithListeners<VIconBtnProps, VIconBtnEmits>
  progress?: number
  progressColor?: string
  progressVariant?: 'default' | 'pill' | 'wavy'
  rounded?: string | number | boolean | (string | number | boolean)[]
  seekStep?: MediaSeekStep
  splitTime?: boolean
  src?: string
  srcObject?: MediaProvider | null
  startAt?: string | number
  style?: StyleValue
  theme?: string
  trackColor?: string
  type?: string
  variant?: 'background' | 'player'
  volume?: string | number
  volumeProps?: VMediaVolumeOptions
  volumeSlider?: VMediaVolumeSlider
  width?: string | number
}

type VVideoDefaultKeys =
  | 'autoplay'
  | 'chapters'
  | 'controlsHideDelay'
  | 'controlsVariant'
  | 'density'
  | 'detached'
  | 'duration'
  | 'eager'
  | 'floating'
  | 'hideBuffer'
  | 'hideControls'
  | 'hideFullscreen'
  | 'hideOverlay'
  | 'hidePlay'
  | 'hideProgressBar'
  | 'hideThumb'
  | 'hideVolume'
  | 'muted'
  | 'noFullscreen'
  | 'pills'
  | 'playing'
  | 'progress'
  | 'seekStep'
  | 'splitTime'
  | 'style'
  | 'variant'
  | 'volume'
  | 'volumeSlider'

export type VVideoEmits = {
  error: (value: boolean | MediaError) => true
  loaded: (element: HTMLVideoElement) => true
  'update:error': (value: boolean | MediaError) => true
  'update:playing': (value: boolean) => true
  'update:progress': (value: number) => true
  'update:volume': (value: number) => true
  'update:muted': (value: boolean) => true
}

export declare const VVideo: VuetifyComponent<
  VVideoProps,
  VVideoDefaultKeys,
  VVideoEmits,
  VVideoSlots,
  {
    retry: () => void
    seek: (target: MediaSeekTarget) => void
    skipTo: (percent: number) => void
    toggleFullscreen: () => Promise<void>
    togglePictureInPicture: () => Promise<void>
    _: ComponentInternalInstance
    toggleMuted: () => void
    _allExposed: { toggleMuted: () => void } | {
      retry: () => void
      seek: (target: MediaSeekTarget) => void
      skipTo: (percent: number) => void
      toggleFullscreen: () => Promise<void>
      togglePictureInPicture: () => Promise<void>
    }
    video: ShallowRef<HTMLVideoElement | undefined, HTMLVideoElement | undefined>
  }
>
export type VVideo = InstanceType<typeof VVideo>

export {}
