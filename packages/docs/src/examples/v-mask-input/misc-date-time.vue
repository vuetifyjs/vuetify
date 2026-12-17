<template>
  <v-container max-width="400">
    <v-mask-input
      v-model="model"
      :mask="dateTimeMask"
      :placeholder="format === 'ampm' ? 'YYYY-MM-DD hh:mm AM' : 'YYYY-MM-DD HH:mm'"
      label="Starts"
      persistent-placeholder
      return-masked-value
      @paste.capture="onPaste"
    >
      <template v-slot:append-inner>
        <v-icon-btn aria-label="Choose date" icon="$calendar" variant="text" @click="dateDialog = true"></v-icon-btn>
        <v-icon-btn aria-label="Choose time" icon="$clock" variant="text" @click="timeDialog = true"></v-icon-btn>
      </template>
    </v-mask-input>

    <v-switch
      v-model="format"
      color="primary"
      density="compact"
      false-value="24hr"
      label="12-hour"
      true-value="ampm"
      hide-details
    ></v-switch>

    <v-dialog v-model="dateDialog" width="auto">
      <v-confirm-edit v-model="date" @cancel="dateDialog = false" @save="dateDialog = false">
        <template v-slot:default="{ model: proxy, actions }">
          <v-date-picker v-model="proxy.value" show-adjacent-months>
            <template v-slot:actions>
              <component :is="actions"></component>
            </template>
          </v-date-picker>
        </template>
      </v-confirm-edit>
    </v-dialog>

    <v-dialog v-model="timeDialog" width="auto">
      <v-confirm-edit v-model="time" @cancel="timeDialog = false" @save="timeDialog = false">
        <template v-slot:default="{ model: proxy, actions }">
          <v-time-picker v-model="proxy.value" :format="format" variant="dial">
            <template v-slot:actions>
              <component :is="actions"></component>
            </template>
          </v-time-picker>
        </template>
      </v-confirm-edit>
    </v-dialog>
  </v-container>
</template>

<script setup>
  import { computed, shallowRef, watch } from 'vue'
  import { useDate } from 'vuetify'

  const adapter = useDate()

  const initialDay = adapter.toISO(adapter.date()) // could be a prop
  const initialTime = '09:00' // could be a prop
  const format = shallowRef('24hr') // could be a prop: 'ampm' | '24hr'

  const dateTimeMask = computed(() => [
    { size: 4, key: 'year', pad: false },
    '-',
    { size: 2, key: 'month', min: 1, max: 12 },
    '-',
    { size: 2, min: 1, max: ({ year, month }) => new Date(Number(year) || 2000, Number(month) || 1, 0).getDate() },
    ' ',
    ...(format.value === 'ampm'
      ? [{ size: 2, min: 1, max: 12 }, ':', { size: 2, max: 59 }, ' ', { size: 2, pattern: /[apm]/i, convert: v => v.toUpperCase() }]
      : [{ size: 2, max: 23 }, ':', { size: 2, max: 59 }]),
  ])

  const model = shallowRef(null)
  const dateDialog = shallowRef(false)
  const timeDialog = shallowRef(false)

  const dayPart = computed(() => /^\d{4}-\d{2}-\d{2}/.exec(model.value ?? '')?.[0] ?? null)
  const timePart = computed(() => {
    const match = /(\d{2}):(\d{2})(?: ([AP])M)?$/.exec(model.value ?? '')
    return match && to24(match[1], match[2], match[3])
  })

  // 'HH:mm' is what the pickers take
  function to24 (hours, minutes, period) {
    const hour = period ? Number(hours) % 12 + (/p/i.test(period) ? 12 : 0) : Number(hours)
    return hour < 24 && Number(minutes) < 60 ? `${String(hour).padStart(2, '0')}:${minutes}` : null
  }

  function toText (time) {
    if (format.value !== 'ampm') return time
    const hour = Number(time.slice(0, 2))
    return `${String(hour % 12 || 12).padStart(2, '0')}${time.slice(2)} ${hour < 12 ? 'AM' : 'PM'}`
  }

  // the mask can't turn 2:30 PM into 14:30 or back, a pasted time is converted before it gets there
  function onPaste (e) {
    const match = /^\s*(\d{4}-\d{2}-\d{2})?[\sT]*(\d{1,2}):(\d{2})(?::\d{2})?\s*(?:([ap])\.?m?\.?)?\s*$/i.exec(e.clipboardData.getData('text'))
    const time = match && to24(match[2], match[3], match[4])
    if (!time) return

    e.preventDefault()
    e.stopPropagation()
    model.value = `${match[1] ?? dayPart.value ?? initialDay} ${toText(time)}`
  }

  watch(format, () => {
    if (timePart.value) model.value = `${dayPart.value} ${toText(timePart.value)}`
  })

  const date = computed({
    get: () => dayPart.value && adapter.parseISO(dayPart.value),
    set: value => {
      // the first date of an empty field goes on to its time
      if (!timePart.value) timeDialog.value = true
      model.value = `${adapter.toISO(value)} ${toText(timePart.value ?? initialTime)}`
    },
  })

  const time = computed({
    get: () => timePart.value,
    set: value => model.value = `${dayPart.value ?? initialDay} ${toText(value)}`,
  })
</script>
