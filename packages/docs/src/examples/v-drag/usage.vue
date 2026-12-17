<template>
  <v-sheet class="d-flex flex-column mx-auto pa-4" height="240" max-width="600" border rounded>
    <v-toolbar
      class="align-self-start w-auto"
      color="surface-variant"
      density="compact"
      rounded
      v-drag.parent.handle="{ position, onMove }"
    >
      <v-icon
        aria-label="Move toolbar"
        class="mx-2"
        icon="mdi-drag"
        tabindex="0"
        data-drag-handle
      ></v-icon>
      <v-btn icon="mdi-format-bold"></v-btn>
      <v-btn icon="mdi-format-italic"></v-btn>
      <v-btn icon="mdi-format-underline"></v-btn>
    </v-toolbar>

    <div class="mt-auto text-end text-body-small text-medium-emphasis">x: {{ position.x }}, y: {{ position.y }}</div>
  </v-sheet>
</template>

<script setup>
  import { shallowRef } from 'vue'

  const position = shallowRef({ x: 0, y: 0 })

  function onMove ({ x, y }) {
    position.value = { x: Math.round(x), y: Math.round(y) }
  }
</script>
