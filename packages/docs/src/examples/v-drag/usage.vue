<template>
  <v-sheet class="editor mx-auto pa-4" max-width="600" border rounded>
    <v-toolbar
      class="toolbar"
      color="surface-variant"
      density="compact"
      rounded
      v-drag.parent.handle="{ position, onEnd: s => position = { x: s.x, y: s.y } }"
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

    <div class="text-body-small text-medium-emphasis position">x: {{ position.x }}, y: {{ position.y }}</div>
  </v-sheet>
</template>

<script setup>
  import { shallowRef } from 'vue'

  const position = shallowRef({ x: 0, y: 0 })
</script>

<style scoped>
  .editor {
    position: relative;
    height: 240px;
  }

  .toolbar {
    width: max-content;
  }

  .position {
    position: absolute;
    bottom: 12px;
    inset-inline-end: 16px;
  }
</style>
