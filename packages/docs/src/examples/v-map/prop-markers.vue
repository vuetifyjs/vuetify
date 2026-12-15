<template>
  <div>
    <v-alert v-if="error" :text="error" type="error" variant="tonal"></v-alert>

    <v-sheet class="overflow-hidden" color="surface-light" elevation="4" rounded="xl">
      <v-progress-linear v-if="!svg && !error" aria-label="Loading map" indeterminate></v-progress-linear>
      <v-map
        v-if="svg"
        :center="center"
        :dot-columns="columns"
        :markers="offices"
        :svg="svg"
        :variant="variant"
        height="auto"
        label="Offices"
        style="aspect-ratio: 3 / 2"
        zoom="2"
        wheel-zoom
      >
        <v-sheet
          class="d-flex align-center ga-4 pa-2 pr-4 position-absolute"
          elevation="2"
          rounded="pill"
          style="inset: auto 0 16px; width: fit-content; margin-inline: auto"
        >
          <v-btn-toggle
            v-model="variant"
            density="comfortable"
            rounded="pill"
            variant="outlined"
            divided
            mandatory
          >
            <v-btn text="Shapes" value="default"></v-btn>
            <v-btn text="Dots" value="dots"></v-btn>
          </v-btn-toggle>

          <v-slider
            v-model="columns"
            :disabled="variant !== 'dots'"
            aria-label="Dot columns"
            max="200"
            min="90"
            step="10"
            thumb-size="30"
            variant="pill"
            width="240"
            hide-details
            thumb-label
          ></v-slider>
        </v-sheet>

        <template v-slot:marker-popup="{ marker }">
          <v-card :subtitle="marker.subtitle" :title="marker.title" rounded="lg"></v-card>
        </template>
      </v-map>
    </v-sheet>

    <p class="mt-3 text-label-small text-medium-emphasis">
      Map by <a href="https://github.com/VictorCazanave/svg-maps/tree/master/packages/world" rel="noopener" target="_blank">SVG Maps</a>
      (<a href="https://creativecommons.org/licenses/by/4.0/" rel="noopener" target="_blank">CC BY 4.0</a>).
    </p>
  </div>
</template>

<script setup>
  import { onMounted, shallowRef } from 'vue'

  const variant = shallowRef('dots')
  const columns = shallowRef(130)
  const svg = shallowRef()
  const error = shallowRef('')
  const center = { x: 505, y: 400 }

  const offices = [
    { title: 'New York', subtitle: 'HQ · 120 people', x: 262, y: 318 },
    { title: 'São Paulo', subtitle: 'Sales · 14 people', x: 345, y: 520 },
    { title: 'London', subtitle: 'Engineering · 40 people', x: 474, y: 293, color: '#ffb300' },
    { title: 'Nairobi', subtitle: 'Support · 9 people', x: 583, y: 462 },
    { title: 'Bengaluru', subtitle: 'Engineering · 65 people', x: 705, y: 420 },
    { title: 'Tokyo', subtitle: 'Sales · 11 people', x: 858, y: 360 },
    { title: 'Sydney', subtitle: 'Support · 7 people', x: 905, y: 590 },
  ]

  onMounted(async () => {
    try {
      const response = await fetch('https://cdn.jsdelivr.net/npm/@svg-maps/world@2.0.0/world.svg')
      if (!response.ok) throw new Error(`HTTP ${response.status}`)
      svg.value = await response.text()
    } catch {
      error.value = 'Could not load the map from jsDelivr.'
    }
  })
</script>
