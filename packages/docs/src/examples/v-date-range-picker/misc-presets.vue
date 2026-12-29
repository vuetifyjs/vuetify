<template>
  <v-container fluid>
    <div class="d-flex overflow-x-auto pb-2">
      <v-card class="d-flex flex-shrink-0 mx-auto" elevation="2" rounded>
        <v-list
          :items="presets"
          :selected="selectedPreset"
          density="compact"
          width="180"
          mandatory
          nav
          return-object
          @update:selected="([preset]) => model = preset.range(adapter.date())"
        ></v-list>

        <v-divider vertical></v-divider>

        <v-date-range-picker v-model="model"></v-date-range-picker>
      </v-card>
    </div>

    <v-row class="mt-4" justify="center">
      <v-chip
        v-if="model.length === 2"
        :text="`${formatDate(model[0])}  ~  ${formatDate(model[1])}`"
      ></v-chip>
    </v-row>
  </v-container>
</template>

<script setup>
  import { computed, ref } from 'vue'
  import { useDate } from 'vuetify'

  const adapter = useDate()
  const formatDate = v => adapter.format(adapter.date(v), 'keyboardDate')

  const presets = [
    { title: 'Last 7 days', range: today => [adapter.addDays(today, -6), today] },
    { title: 'Last 30 days', range: today => [adapter.addDays(today, -29), today] },
    { title: 'This month', range: today => [adapter.startOfMonth(today), today] },
    {
      title: 'Last month',
      range: today => {
        const lastMonth = adapter.addMonths(today, -1)
        return [adapter.startOfMonth(lastMonth), adapter.endOfMonth(lastMonth)]
      },
    },
  ]

  const model = ref(presets[0].range(adapter.date()))
  const selectedPreset = computed(() => {
    if (model.value.length !== 2) return []

    const today = adapter.date()
    const match = presets.find(({ range }) =>
      range(today).every((date, i) => adapter.isSameDay(date, model.value[i]))
    )
    return match ? [match] : []
  })
</script>
