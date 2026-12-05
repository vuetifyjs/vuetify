// Utilities
import { computed, onScopeDispose, shallowRef, toRef, toValue, watch } from 'vue'
import { isNullOrUndefined } from '@/util'

// Types
import type { MaybeRefOrGetter, Ref } from 'vue'
import type { Side } from './VSwipe.types'

const MOMENTUM_VELOCITY = 0.5 // px/ms
const VELOCITY_WINDOW = 100 // ms
const MOMENTUM_DISTANCE = 24
const FRAME_DURATION = 16 // ms
const OVERDRAG_MAX = 16
const OVERDRAG_RESISTANCE = 50

interface Sample {
  x: number
  time: number
}

export interface SwipeProps {
  dismiss: boolean
  reveal?: number
  threshold: number
  triggerDelay: number
}

export interface SwipeOptions {
  isRtl: MaybeRefOrGetter<boolean>
  hasActions: (side: Side) => boolean
  width: () => number
}

function resist (x: number, limit: number) {
  const overdrag = Math.abs(x) - limit
  if (overdrag <= 0) return x

  return Math.sign(x) * (limit + OVERDRAG_MAX * overdrag / (overdrag + OVERDRAG_RESISTANCE))
}

function getVelocity (samples: Sample[]) {
  const now = performance.now()
  const recent = samples.filter(sample => now - sample.time <= VELOCITY_WINDOW)
  if (recent.length < 2) return 0

  const first = recent[0]
  const last = recent[recent.length - 1]

  return (last.x - first.x) / Math.max(FRAME_DURATION, last.time - first.time)
}

export function useSwipe (props: SwipeProps, model: Ref<Side | null | undefined>, options: SwipeOptions) {
  const dragOffset = shallowRef<number | null>(null)
  const dismissed = shallowRef<Side | null>(null)
  const nudged = shallowRef<Side | null>(null)
  const held = shallowRef(false)

  let startOffset = 0
  let samples: Sample[] = []

  function sideOf (x: number): Side | null {
    if (!x) return null

    return (x > 0) !== toValue(options.isRtl) ? 'start' : 'end'
  }

  function signOf (side: Side) {
    return (side === 'start') !== toValue(options.isRtl) ? 1 : -1
  }

  const dragging = toRef(() => !isNullOrUndefined(dragOffset.value))
  const revealed = toRef(() => !isNullOrUndefined(props.reveal) && !!model.value && options.hasActions(model.value))

  const offset = computed(() => {
    if (dragging.value) return dragOffset.value!
    if (dismissed.value) return signOf(dismissed.value) * options.width()
    if (nudged.value) return signOf(nudged.value) * props.threshold
    if (revealed.value) return signOf(model.value!) * props.reveal!

    return 0
  })

  const side = toRef(() => sideOf(offset.value))
  const pastThreshold = toRef(() => Math.abs(offset.value) >= props.threshold)
  const armed = toRef(() => {
    if (!pastThreshold.value) return false

    return held.value || !props.triggerDelay || !dragging.value
  })

  let delayTimeout = -1

  watch(pastThreshold, value => {
    clearTimeout(delayTimeout)
    held.value = false

    if (value && props.triggerDelay) {
      delayTimeout = window.setTimeout(() => held.value = true, props.triggerDelay)
    }
  })

  onScopeDispose(() => clearTimeout(delayTimeout))

  function start () {
    if (dismissed.value || nudged.value) return false

    startOffset = offset.value
    samples = [{ x: startOffset, time: performance.now() }]

    return true
  }

  function move (delta: number) {
    const next = startOffset + delta
    const nextSide = sideOf(next)
    const limit = props.reveal ?? (props.dismiss ? Infinity : props.threshold)
    const x = nextSide && options.hasActions(nextSide) ? resist(next, limit) : 0

    samples.push({ x, time: performance.now() })
    dragOffset.value = x
  }

  function end (): Side | null {
    const x = dragOffset.value ?? 0
    const released = sideOf(x)
    const velocity = getVelocity(samples)
    const hasMomentum = !isNullOrUndefined(props.reveal) &&
      Math.abs(velocity) > MOMENTUM_VELOCITY &&
      Math.abs(x - startOffset) >= MOMENTUM_DISTANCE
    const open = hasMomentum ? Math.sign(velocity) === Math.sign(x) : armed.value

    dragOffset.value = null

    if (released && open) return released

    model.value = null

    return null
  }

  function reset () {
    dismissed.value = null
    model.value = null
  }

  return {
    armed,
    dismissed,
    dragging,
    offset,
    side,
    nudged,
    signOf,
    start,
    move,
    end,
    reset,
  }
}
