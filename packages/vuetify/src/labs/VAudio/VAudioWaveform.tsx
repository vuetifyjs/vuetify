// Styles
import './VAudioWaveform.sass'

// Components
import { makeVMediaProgressBarProps, VMediaProgressBar } from '@/labs/VMediaProgressBar/VMediaProgressBar'

// Composables
import { useTextColor } from '@/composables/color'
import { makeDimensionProps, useDimension } from '@/composables/dimensions'
import { useProxiedModel } from '@/composables/proxiedModel'
import { useElementSize } from '@/composables/resizeObserver'

// Utilities
import { computed, inject, onBeforeUnmount, shallowRef, toRef, watch } from 'vue'
import { decodePeaks, downsamplePeaks, normalizePeaks, spectrumBands } from './peaks'
import { VAudioSymbol } from './shared'
import {
  clamp,
  consoleWarn,
  easingPatterns,
  genericComponent,
  IN_BROWSER,
  isNullOrUndefined,
  omit,
  PREFERS_REDUCED_MOTION,
  propsFactory,
  templateRef,
  useRender,
} from '@/util'

// Types
import type { PropType } from 'vue'
import type { SampleStrategy } from './peaks'
import type { AudioGraph } from './shared'
import type { VMediaProgressBarSlots } from '@/labs/VMediaProgressBar/VMediaProgressBar'

export type VAudioWaveformSlots = {
  tooltip: VMediaProgressBarSlots['tooltip']
}

const RISE_DURATION = 400
const RISE_STAGGER = 400
const LIVE_INTERVAL = 66
const SPECTRUM_AVERAGE = 0.05
const SPECTRUM_SWING = 0.16
const SPECTRUM_GATE = 0.25
const SPECTRUM_RISE = 0.3
const SPECTRUM_FALL = 0.08
const SPECTRUM_SETTLED = 0.002

export const makeVAudioWaveformProps = propsFactory({
  peaks: Array as PropType<readonly number[]>,
  peaksSource: Blob,
  bars: [Number, String],
  barWidth: {
    type: [Number, String],
    default: 2,
  },
  barGap: {
    type: [Number, String],
    default: 1,
  },
  barRadius: {
    type: [Number, String],
    default: 1,
  },
  normalize: {
    type: Boolean,
    default: true,
  },
  sampleStrategy: {
    type: String as PropType<SampleStrategy>,
    default: 'peak',
  },
  mirror: [Boolean, Number, String],
  live: [Boolean, String] as PropType<boolean | 'spectrum'>,

  ...omit(makeDimensionProps(), ['height']),
  ...omit(makeVMediaProgressBarProps({ height: 32 }), ['variant']),
}, 'VAudioWaveform')

export const VAudioWaveform = genericComponent<VAudioWaveformSlots>()({
  name: 'VAudioWaveform',

  props: makeVAudioWaveformProps(),

  emits: {
    'update:modelValue': (value: number) => true,
    'drag:start': (value: number) => true,
    'drag:end': (value: number) => true,
  },

  setup (props, { emit, slots }) {
    const audio = inject(VAudioSymbol, null)
    const model = useProxiedModel(props, 'modelValue')
    const { textColorClasses: bgColorClasses, textColorStyles: bgColorStyles } = useTextColor(() => props.bgColor)
    const { textColorClasses, textColorStyles } = useTextColor(() => props.color)
    const { dimensionStyles } = useDimension(props)
    const resizeRef = templateRef()
    const { width } = useElementSize(() => resizeRef.el)

    const decoded = shallowRef<number[]>()
    const history = shallowRef<number[]>([])
    const levels = shallowRef<number[]>([])
    const spectrum = toRef(() => props.live === 'spectrum')
    const sampling = toRef(() => !!props.live && !!audio?.playing.value && !(spectrum.value && PREFERS_REDUCED_MOTION()))

    const barWidth = toRef(() => Math.max(0.5, Number(props.barWidth) || 1))
    const barGap = toRef(() => Math.max(0, Number(props.barGap) || 0))
    const height = toRef(() => Math.max(1, Number(props.height) || 1))
    const mirror = toRef(() => props.mirror === true ? 1 : clamp(Number(props.mirror) || 0, 0, 1))

    const barCount = toRef(() => !isNullOrUndefined(props.bars)
      ? Math.max(1, Number(props.bars) || 1)
      : Math.floor((width.value + barGap.value) / (barWidth.value + barGap.value)))

    const resting = computed(() => props.peaks?.length
      ? downsamplePeaks(props.peaks, barCount.value, props.sampleStrategy).map(v => clamp(v, 0, 1))
      : Array.from({ length: barCount.value }, () => 0))

    const bars = computed(() => {
      const source = spectrum.value
        ? levels.value.length ? levels.value : resting.value
        : props.live ? history.value : props.peaks ?? decoded.value
      if (!source?.length) return Array.from({ length: barCount.value }, () => 0)

      const fitted = source.length <= barCount.value
        ? source
        : props.live
          ? source.slice(-barCount.value)
          : downsamplePeaks(source, barCount.value, props.sampleStrategy)

      return props.normalize && !props.live
        ? normalizePeaks(fitted)
        : fitted.map(v => clamp(v, 0, 1))
    })

    watch(() => props.max > 0 && !props.live && !props.peaks?.length && props.peaksSource, (source, _, onCleanup) => {
      decoded.value = undefined
      if (!IN_BROWSER || !source) return

      const controller = new AbortController()
      onCleanup(() => controller.abort())
      decodePeaks(source, {
        buckets: 1024,
        strategy: props.sampleStrategy,
        duration: props.max,
        signal: controller.signal,
        onProgress: peaks => {
          decoded.value = peaks
        },
      }).then(
        peaks => {
          if (peaks) {
            decoded.value = peaks
          } else {
            consoleWarn('VAudioWaveform: peaks-source not decoded. Formats other than MP3 and AAC decode only up to 30 minutes.')
          }
        },
        error => {
          if (controller.signal.aborted) return

          consoleWarn(`VAudioWaveform: peaks-source not decoded. ${error}`)
        },
      )
    }, { immediate: true })

    watch(() => props.max, max => {
      if (!max) history.value = []
    })

    function connectAnalyser () {
      const el = audio?.media.value
      if (!props.live || !audio || !el) return

      if (!audio.graph) {
        // a cross-origin element without CORS taints the graph and goes silent
        if (!el.crossOrigin && new URL(el.currentSrc, location.href).origin !== location.origin) {
          consoleWarn('VAudioWaveform: live on a cross-origin src requires the crossorigin prop on v-audio')
          return
        }

        const audioContext = new AudioContext()
        const analyser = audioContext.createAnalyser()
        audioContext.createMediaElementSource(el).connect(analyser)
        analyser.connect(audioContext.destination)
        // only affects frequency data, the scrolling waveform reads the time domain
        analyser.smoothingTimeConstant = 0.7
        analyser.minDecibels = -70
        analyser.maxDecibels = -20
        audio.graph = { audioContext, analyser, buffer: new Float32Array(analyser.fftSize) }
      }

      if (audio.graph.audioContext.state === 'suspended') {
        audio.graph.audioContext.resume()
      }
    }

    audio?.playHooks.add(connectAnalyser)

    let liveFrame = -1
    let lastPush = 0
    let frequencyData = new Uint8Array(0)
    let averages: number[] = []

    function spectrumTargets (graph: AudioGraph) {
      if (frequencyData.length !== graph.analyser.frequencyBinCount) {
        frequencyData = new Uint8Array(graph.analyser.frequencyBinCount)
      }
      graph.analyser.getByteFrequencyData(frequencyData)

      const bands = spectrumBands(frequencyData, barCount.value, graph.audioContext.sampleRate / graph.analyser.fftSize)
      averages = averages.length === bands.length
        ? averages.map((average, index) => average + (bands[index] - average) * SPECTRUM_AVERAGE)
        : bands

      return bands.map((band, index) =>
        clamp(0.5 + (band - averages[index]) / SPECTRUM_SWING, 0, 1) * clamp(averages[index] / SPECTRUM_GATE, 0, 1)
      )
    }

    function sampleSpectrum (graph: AudioGraph) {
      const targets = sampling.value ? spectrumTargets(graph) : resting.value
      let settled = true

      levels.value = targets.map((target, index) => {
        const current = levels.value[index] ?? resting.value[index] ?? 0
        settled &&= Math.abs(target - current) < SPECTRUM_SETTLED
        return current + (target - current) * (target > current ? SPECTRUM_RISE : SPECTRUM_FALL)
      })

      return settled
    }

    function sampleLevel (now: number) {
      const graph = audio?.graph
      if (graph && spectrum.value) {
        if (sampleSpectrum(graph) && !sampling.value) {
          levels.value = []
          return
        }
      } else if (graph) {
        graph.analyser.getFloatTimeDomainData(graph.buffer)
        const level = graph.buffer.reduce((max, value) => Math.max(max, Math.abs(value)), 0)

        // without a fixed `bars` the history is capped at 512, wider waveforms show an empty left edge
        const count = Math.max(1, Number(props.bars) || 512)
        if (now - lastPush >= LIVE_INTERVAL || history.value.length !== count) {
          const next = history.value.length === count ? history.value.slice(1) : Array(count - 1).fill(0)
          next.push(level)
          history.value = next
          lastPush = now
        }

        const shift = Math.min(1, (now - lastPush) / LIVE_INTERVAL)
        resizeRef.el?.style.setProperty('--v-audio-waveform-shift', String(shift))
      }
      liveFrame = requestAnimationFrame(sampleLevel)
    }

    watch(sampling, active => {
      if (!IN_BROWSER) return

      cancelAnimationFrame(liveFrame)
      if (active) connectAnalyser()
      // paused spectrum keeps easing toward the resting peaks and stops itself once settled
      if (active || levels.value.length) {
        liveFrame = requestAnimationFrame(sampleLevel)
      }
    }, { immediate: true })

    const heights = shallowRef<number[]>([])
    let riseFrame = -1
    let revealed = false

    watch(bars, target => {
      if (IN_BROWSER) {
        cancelAnimationFrame(riseFrame)
      }
      const from = heights.value.length === target.length
        ? heights.value
        : revealed ? undefined : target.map(() => 0)
      revealed = target.some(value => value > 0)

      if (!from || props.live || !IN_BROWSER || PREFERS_REDUCED_MOTION()) {
        heights.value = target
        return
      }

      const rising = target.flatMap((value, index) => !from[index] && value ? [index] : [])
      const delays = target.map(() => 0)
      rising.forEach((index, rank) => {
        delays[index] = rank / rising.length * RISE_STAGGER
      })

      const start = performance.now()
      function step (now: number) {
        let running = false
        heights.value = target.map((to, index) => {
          const progress = clamp((now - start - delays[index]) / RISE_DURATION, 0, 1)
          running ||= progress < 1
          return from![index] + (to - from![index]) * easingPatterns.easeOutCubic(progress)
        })
        if (running) {
          riseFrame = requestAnimationFrame(step)
        }
      }
      riseFrame = requestAnimationFrame(step)
    }, { immediate: true })

    onBeforeUnmount(() => {
      cancelAnimationFrame(riseFrame)
      cancelAnimationFrame(liveFrame)
      audio?.playHooks.delete(connectAnalyser)
    })

    const viewBox = computed(() => {
      const contentWidth = bars.value.length * barWidth.value + Math.max(0, bars.value.length - 1) * barGap.value
      return { width: Math.max(contentWidth, 1), height: height.value }
    })

    // one path, not a rect per bar: restyling hundreds of rects on every progress frame dominates the frame
    const path = computed(() => {
      const boxHeight = viewBox.value.height
      const baseline = boxHeight / (1 + mirror.value)
      const thickness = barWidth.value
      const scale = width.value ? width.value / viewBox.value.width : 1
      const renderedWidth = thickness * scale
      const radius = renderedWidth < 3 ? 0 : Math.min(Number(props.barRadius) || 0, renderedWidth / 2)
      const anchored = !isNullOrUndefined(props.mirror) && props.mirror !== false
      let d = ''

      heights.value.forEach((level, index) => {
        const barHeight = Math.max(1, level * baseline)
        const x = index * (thickness + barGap.value)
        const y = anchored ? baseline - barHeight : (boxHeight - barHeight) / 2
        const ry = Math.min(radius, barHeight / 2)
        const rx = ry / scale

        d += ry > 0
          ? `M${x + rx} ${y}h${thickness - 2 * rx}a${rx} ${ry} 0 0 1 ${rx} ${ry}v${barHeight - 2 * ry}a${rx} ${ry} 0 0 1 ${-rx} ${ry}` +
            `h${2 * rx - thickness}a${rx} ${ry} 0 0 1 ${-rx} ${-ry}v${2 * ry - barHeight}a${rx} ${ry} 0 0 1 ${rx} ${-ry}z`
          : `M${x} ${y}h${thickness}v${barHeight}h${-thickness}z`
      })

      return d
    })

    function renderBars (layers: readonly ('track' | 'buffer' | 'progress')[]) {
      return (
        <svg
          class="v-audio-waveform__svg"
          viewBox={ `0 0 ${viewBox.value.width} ${viewBox.value.height}` }
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          { layers.map(layer => (
            <g
              key={ layer }
              class={[`v-audio-waveform__${layer}`, layer === 'track' && bgColorClasses.value]}
              style={ layer === 'track' ? bgColorStyles.value : undefined }
            >
              <path class="v-audio-waveform__bars" d={ path.value } />
              { !!mirror.value && (
                <g
                  class="v-audio-waveform__mirror"
                  transform={ `translate(0, ${viewBox.value.height}) scale(1, ${-mirror.value})` }
                >
                  <path class="v-audio-waveform__bars" d={ path.value } />
                </g>
              )}
            </g>
          ))}
        </svg>
      )
    }

    useRender(() => {
      if (spectrum.value) {
        return (
          <div
            ref={ resizeRef }
            class={[
              'v-audio-waveform',
              'v-audio-waveform--spectrum',
              textColorClasses.value,
              props.class,
            ]}
            style={[
              dimensionStyles.value,
              textColorStyles.value,
              props.style,
            ]}
            aria-hidden="true"
          >
            { renderBars(['progress']) }
          </div>
        )
      }

      const progressBarProps = VMediaProgressBar.filterProps(props)
      const layers = props.buffer > 0
        ? ['track', 'buffer', 'progress'] as const
        : ['track', 'progress'] as const

      return (
        <VMediaProgressBar
          ref={ resizeRef }
          { ...progressBarProps }
          class={[
            'v-audio-waveform',
            { 'v-audio-waveform--live': props.live },
            props.class,
          ]}
          style={[
            { '--v-audio-waveform-step': barWidth.value + barGap.value },
            omit(dimensionStyles.value, ['height']),
            props.style,
          ]}
          modelValue={ model.value }
          disabled={ props.disabled && !props.live }
          readonly={ props.readonly || !!props.live }
          tooltip={ !props.live && props.tooltip }
          thumb={ props.thumb && !props.live }
          onUpdate:modelValue={ (value: number) => model.value = value }
          onDrag:start={ (value: number) => emit('drag:start', value) }
          onDrag:end={ (value: number) => emit('drag:end', value) }
        >
          {{
            default: () => renderBars(layers),
            tooltip: slots.tooltip,
          }}
        </VMediaProgressBar>
      )
    })

    return {}
  },
})

export type VAudioWaveform = InstanceType<typeof VAudioWaveform>
