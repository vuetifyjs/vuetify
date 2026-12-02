<template>
  <div class="d-flex flex-column ga-4">
    <div class="d-flex align-center justify-center ga-6">
      <div class="d-flex flex-column align-center ga-2">
        <div class="d-flex align-center bg-surface-light rounded-pill" style="width: 240px; height: 16px">
          <v-card
            :color="enabled ? 'primary' : 'grey'"
            class="d-flex align-center justify-center flex-shrink-0 hover-elevation-4"
            height="32"
            tabindex="0"
            width="56"
            v-drag.x.parent="{ disabled: !enabled, onMove: s => offset = Math.round(s.x) }"
          >
            <v-icon icon="mdi-pan-horizontal" size="32"></v-icon>
          </v-card>
        </div>
        <span class="text-body-small">{{ offset }}px</span>
      </div>

      <div class="d-flex flex-column align-center ga-2">
        <div class="pa-1 bg-surface-light rounded-pill" style="width: 32px; height: 128px">
          <v-card
            :color="enabled ? `oklch(63% ${level * .0022} 5)` : 'grey'"
            :style="{ scale: enabled ? 1 : .75 }"
            class="hover-elevation-4"
            height="24"
            rounded="circle"
            tabindex="0"
            width="24"
            v-drag.y.parent="{ disabled: !enabled, onMove: s => level = Math.round(100 - s.y / 96 * 100) }"
          ></v-card>
        </div>
        <span class="text-body-small">{{ level }}%</span>
      </div>
    </div>

    <v-switch
      v-model="enabled"
      class="flex-grow-0"
      inset="material"
      label="Enabled"
      size="small"
      hide-details
    ></v-switch>
  </div>
</template>

<script setup>
  import { shallowRef } from 'vue'

  const enabled = shallowRef(true)
  const offset = shallowRef(0)
  const level = shallowRef(100)
</script>
