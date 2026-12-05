<template>
  <v-sheet class="pa-4 overflow-x-hidden" color="surface-light">
    <v-swipe
      :start-icon="saved ? 'mdi-bookmark-outline' : 'mdi-bookmark'"
      :threshold="60"
      :trigger-delay="200"
      class="mx-auto"
      rounded="lg"
      start-color="primary"
      style="max-width: 400px"
      @swipe:start="saved = !saved"
    >
      <v-card
        rounded="lg"
        subtitle="Saved route"
        text="12 km loop with a lake halfway. Swipe right to save it."
        title="Mountain trail"
      >
        <template v-slot:append>
          <v-icon v-if="saved" color="primary" icon="mdi-bookmark"></v-icon>
        </template>
      </v-card>
    </v-swipe>
  </v-sheet>
</template>

<script setup>
  import { shallowRef } from 'vue'

  const saved = shallowRef(false)
</script>

<script>
  export default {
    data: () => ({
      saved: false,
    }),
  }
</script>
