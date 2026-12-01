<template>
  <div class="area d-flex align-center justify-center ga-6">
    <div class="track">
      <v-sheet
        class="knob"
        color="primary"
        rounded="circle"
        tabindex="0"
        v-drag.x.parent="{ disabled: !enabled }"
      ></v-sheet>
    </div>

    <div class="track track--vertical">
      <v-sheet
        class="knob"
        color="pink"
        rounded="circle"
        tabindex="0"
        v-drag.y.parent="{ disabled: !enabled }"
      ></v-sheet>
    </div>

    <v-switch
      v-model="enabled"
      class="toggle"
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
</script>

<style scoped>
  .area {
    position: relative;
  }

  .toggle {
    position: absolute;
    bottom: 0;
    inset-inline-start: 0;
    flex: none;
  }

  .track {
    width: 240px;
    height: 24px;
    border-radius: 12px;
    background: rgba(var(--v-theme-on-surface), .12);
  }

  .track--vertical {
    width: 24px;
    height: 120px;
  }

  .knob {
    width: 24px;
    height: 24px;
  }
</style>
