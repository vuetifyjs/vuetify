<template>
  <v-container max-width="800">
    <v-card class="pa-6" rounded="xl">
      <div class="d-flex flex-wrap ga-6">
        <div class="booking-calendar">
          <div class="d-flex flex-wrap align-center ga-6 px-2 pb-6">
            <span class="text-subtitle-1 font-weight-medium">Consultation</span>
            <span class="d-inline-flex align-center text-medium-emphasis"><v-icon icon="mdi-clock-outline" size="small" start></v-icon> 30 min</span>
            <span class="d-inline-flex align-center text-medium-emphasis"><v-icon icon="mdi-video-outline" size="small" start></v-icon> Video call</span>
          </div>

          <v-date-picker
            v-model="date"
            :allowed-dates="d => isBookable(adapter.toISO(d))"
            :max="max"
            :min="min"
            :show-adjacent-months="false"
            control-variant="modal"
            first-day-of-week="1"
            rounded="lg"
            width="100%"
            hide-header
          >
            <template v-slot:day="{ props: dayProps, item }">
              <v-badge
                :model-value="status(item.isoDate) === 'almost-full'"
                aria-live="off"
                class="w-100"
                color="warning"
                location="top end"
                offset-x="4"
                offset-y="4"
                role="presentation"
                dot
              >
                <v-btn
                  v-bind="dayButton(dayProps, item.isoDate)"
                  rounded="lg"
                  width="100%"
                >
                  {{ item.localized }}
                </v-btn>
              </v-badge>
            </template>
          </v-date-picker>
        </div>

        <v-card
          class="booking-times d-flex flex-column pa-5"
          color="surface-light"
          rounded="lg"
          flat
        >
          <div class="d-flex align-center mb-5">
            <span class="text-subtitle-1">
              {{ date ? adapter.format(date, 'normalDateWithWeekday') : 'Pick a day' }}
            </span>

            <v-spacer></v-spacer>

            <v-tabs
              v-model="hour12"
              height="32"
              inset-padding="2"
              inset
            >
              <v-tab :value="true" min-width="0" size="small" text="12h"></v-tab>
              <v-tab :value="false" min-width="0" size="small" text="24h"></v-tab>
            </v-tabs>
          </div>

          <div
            v-if="holiday"
            class="d-flex flex-column flex-1-1 align-center justify-center text-center"
          >
            <div class="text-headline-small mb-2">{{ holiday }}</div>
            <div class="text-medium-emphasis">The studio is closed. Pick another day.</div>
          </div>

          <div v-else class="booking-slots">
            <v-btn
              v-for="slot in hostSlots"
              :key="slot"
              :class="{ 'text-decoration-line-through': !slots.includes(slot) }"
              :color="slots.includes(slot) ? 'primary' : undefined"
              :disabled="!slots.includes(slot)"
              :text="formatTime(slot)"
              :variant="slot === time ? 'flat' : slots.includes(slot) ? 'tonal' : 'text'"
              @click="time = slot"
            ></v-btn>
          </div>

          <v-spacer v-if="!holiday"></v-spacer>

          <v-autocomplete
            v-model="timeZone"
            :items="timeZones"
            class="flex-grow-0 mt-6"
            density="compact"
            label="Time zone"
            variant="outlined"
            hide-details
          ></v-autocomplete>
        </v-card>
      </div>

      <div class="d-flex justify-center mt-6">
        <v-btn
          :color="time ? 'primary' : undefined"
          :disabled="!time"
          append-icon="mdi-chevron-right"
          max-width="320"
          text="Continue"
          width="100%"
        ></v-btn>
      </div>
    </v-card>
  </v-container>
</template>

<script setup>
  import { computed, mergeProps, shallowRef, watch } from 'vue'
  import { useDate } from 'vuetify'

  const adapter = useDate()

  const min = '2026-12-07'
  const max = '2027-01-10'
  const hostSlots = Array.from({ length: 12 }, (_, i) => `${String(9 + Math.floor(i / 2)).padStart(2, '0')}:${i % 2 ? '30' : '00'}`)
  const holidays = {
    '2026-12-24': 'Christmas Eve',
    '2026-12-25': 'Christmas Day',
    '2026-12-26': 'Boxing Day',
    '2026-12-31': 'New Year\'s Eve',
    '2027-01-01': 'New Year\'s Day',
    '2027-01-06': 'Epiphany',
  }

  const looks = {
    'out-of-range': { class: 'opacity-20' },
    closed: { class: 'opacity-30' },
    full: { class: 'opacity-50 text-decoration-line-through' },
    'almost-full': { color: 'success', variant: 'tonal' },
    holiday: { color: 'error', variant: 'tonal' },
    available: { color: 'success', variant: 'tonal' },
  }

  const date = shallowRef(adapter.date('2026-12-09'))
  const time = shallowRef()
  const hour12 = shallowRef(new Intl.DateTimeFormat(undefined, { hour: 'numeric' }).resolvedOptions().hour12 ?? false)
  const timeZone = shallowRef(Intl.DateTimeFormat().resolvedOptions().timeZone)
  const timeZones = Intl.supportedValuesOf?.('timeZone') ?? [timeZone.value]

  const holiday = computed(() => date.value ? holidays[adapter.toISO(date.value)] : undefined)
  const slots = computed(() => date.value ? freeSlots(adapter.toISO(date.value)) : [])

  watch(date, () => time.value = undefined)

  function freeSlots (iso) {
    const seed = Number(iso.slice(5, 7)) + Number(iso.slice(8, 10))
    const count = (seed * 7) % 13
    return hostSlots.filter((_, i) => (i * 5 + seed) % 12 < count)
  }

  function status (iso) {
    if (iso < min || iso > max) return 'out-of-range'
    if ([0, 6].includes(new Date(iso).getUTCDay())) return 'closed'
    if (holidays[iso]) return 'holiday'
    const free = freeSlots(iso).length
    if (free === 0) return 'full'
    if (free <= 2) return 'almost-full'
    return 'available'
  }

  function isBookable (iso) {
    return ['available', 'almost-full', 'holiday'].includes(status(iso))
  }

  function dayButton (props, iso) {
    const selected = props.variant === 'flat'
    return mergeProps(props, selected ? {} : looks[status(iso)], {
      'aria-label': `${props['aria-label']}, ${describe(iso)}`,
    })
  }

  function describe (iso) {
    switch (status(iso)) {
      case 'holiday': return holidays[iso]
      case 'closed': return 'closed'
      case 'full': return 'fully booked'
      case 'almost-full': return `${freeSlots(iso).length} slots left`
      case 'available': return 'available'
      default: return 'not bookable'
    }
  }

  function formatTime (slot) {
    const iso = adapter.toISO(date.value)
    return new Intl.DateTimeFormat(undefined, {
      hour: 'numeric',
      minute: '2-digit',
      hour12: hour12.value,
      timeZone: timeZone.value,
    }).format(new Date(`${iso}T${slot}:00`))
  }
</script>

<style scoped>
  .booking-calendar {
    flex: 1 1 360px;
  }

  .booking-times {
    flex: 1 1 260px;
  }

  .booking-slots {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(110px, 1fr));
    gap: 12px;
  }
</style>
