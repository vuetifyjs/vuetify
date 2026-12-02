<template>
  <div class="text-center">
    <v-dialog v-model="dialog" width="400">
      <template v-slot:activator="{ props: activatorProps }">
        <v-btn v-bind="activatorProps" text="Open dialog"></v-btn>
      </template>

      <!-- viewport keeps the whole card on screen -->
      <v-card v-drag.viewport.handle>
        <v-card-title tabindex="0" data-drag-handle>Drag me by the title</v-card-title>
        <v-card-text>
          <v-text-field label="Name" hide-details></v-text-field>
        </v-card-text>
        <v-card-actions>
          <v-btn text="Close" @click="dialog = false"></v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>
  </div>
</template>

<script setup>
  import { shallowRef } from 'vue'

  const dialog = shallowRef(false)
</script>
