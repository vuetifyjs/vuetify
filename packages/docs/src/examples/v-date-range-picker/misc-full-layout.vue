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
          @update:selected="([preset]) => draft = preset.range(adapter.date())"
        ></v-list>

        <v-divider vertical></v-divider>

        <div class="d-flex flex-column">
          <v-date-range-picker v-model="draft" independent-months>
            <template v-slot:footer>
              <v-text-field
                :model-value="formatDate(draft[0])"
                density="compact"
                style="max-width: 140px"
                variant="outlined"
                hide-details
                readonly
              ></v-text-field>
              <span class="text-medium-emphasis">»</span>
              <v-text-field
                :model-value="formatDate(draft[1])"
                density="compact"
                style="max-width: 140px"
                variant="outlined"
                hide-details
                readonly
              ></v-text-field>
              <v-spacer></v-spacer>
              <v-btn text="Cancel" variant="text" @click="draft = applied"></v-btn>
              <v-btn
                :disabled="!hasRange"
                color="primary"
                text="Apply"
                @click="applied = draft"
              ></v-btn>
            </template>
          </v-date-range-picker>
        </div>
      </v-card>
    </div>

    <div class="d-flex align-center justify-center mt-4">
      <v-chip :text="`${formatDate(applied[0])} ~ ${formatDate(applied[1])}`"></v-chip>
      ← click <v-code class="mx-2">Apply</v-code> to sync
    </div>
  </v-container>
</template>

<script setup>
  import { computed, ref } from 'vue'
  import { useDate } from 'vuetify'

  const adapter = useDate()
  const formatDate = v => (v ? adapter.format(adapter.date(v), 'keyboardDate') : '')

  const presets = [
    { title: 'Today', range: today => [today, today] },
    { title: 'Last 7 days', range: today => [adapter.addDays(today, -6), today] },
    { title: 'Last 30 days', range: today => [adapter.addDays(today, -29), today] },
    { title: 'Last 3 months', range: today => [adapter.addMonths(today, -3), today] },
    { title: 'Last 12 months', range: today => [adapter.addMonths(today, -12), today] },
    { title: 'Month to date', range: today => [adapter.startOfMonth(today), today] },
    { title: 'Year to date', range: today => [adapter.startOfYear(today), today] },
  ]

  const applied = ref(presets[1].range(adapter.date()))
  const draft = ref(applied.value)
  const hasRange = computed(() => draft.value.length === 2)
  const selectedPreset = computed(() => {
    if (!hasRange.value) return []

    const today = adapter.date()
    const match = presets.find(({ range }) =>
      range(today).every((date, i) => adapter.isSameDay(date, draft.value[i]))
    )
    return match ? [match] : []
  })
</script>
