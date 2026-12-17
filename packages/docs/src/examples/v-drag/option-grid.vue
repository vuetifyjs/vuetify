<template>
  <div class="board position-relative border border-dashed overflow-hidden" style="height: 224px">
    <v-card
      v-for="node in nodes"
      :key="node.name"
      class="position-absolute top-0 left-0"
      color="surface-variant"
      height="64"
      rounded="lg"
      tabindex="0"
      width="224"
      v-drag.parent="{ position: node.at, grid: 16, onEnd: s => node.at = { x: s.x, y: s.y } }"
    >
      <div class="d-flex align-center ga-4 h-100 px-4">
        <v-icon :icon="node.icon" size="28"></v-icon>
        <div class="min-w-0">
          <div class="text-title-medium text-truncate">{{ node.name }}</div>
          <div class="opacity-70 text-body-small text-truncate">{{ node.spec }}</div>
        </div>
      </div>
    </v-card>
  </div>
</template>

<script setup>
  import { ref } from 'vue'

  const nodes = ref([
    { name: 'lb-1', icon: 'mdi-call-split', spec: 'L7 · 2 replicas', at: { x: 16, y: 16 } },
    { name: 'node-1', icon: 'mdi-server', spec: '8 vCPU · 32 GB', at: { x: 256, y: 16 } },
    { name: 'node-2', icon: 'mdi-server', spec: '8 vCPU · 32 GB', at: { x: 256, y: 112 } },
    { name: 'shard-1', icon: 'mdi-database', spec: '120 GB · primary', at: { x: 16, y: 112 } },
  ])
</script>

<style scoped>
  .board {
    background-image: radial-gradient(circle, rgba(var(--v-theme-on-surface), .2) 1.5px, transparent 2px);
    background-size: 16px 16px;
    background-position: -8px -8px;
    background-repeat: repeat;
  }
</style>
