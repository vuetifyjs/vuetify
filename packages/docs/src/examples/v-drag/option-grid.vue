<template>
  <div class="canvas">
    <v-card
      v-for="node in nodes"
      :key="node.name"
      class="node rounded-lg"
      color="surface-variant"
      tabindex="0"
      v-drag.parent="{ position: node.at, grid: 16, onEnd: s => node.at = { x: s.x, y: s.y } }"
    >
      <div class="d-flex align-center ga-4 h-100 px-4">
        <v-icon :icon="node.icon" size="28"></v-icon>
        <div class="min-w-0">
          <div class="text-title-medium text-truncate">{{ node.name }}</div>
          <div class="spec text-body-small text-truncate">{{ node.spec }}</div>
        </div>
      </div>
    </v-card>
  </div>
</template>

<script setup>
  import { ref } from 'vue'

  const nodes = ref([
    { name: 'ingress-1', icon: 'mdi-scale-balance', spec: 'L7 · 2 replicas', at: { x: 16, y: 16 } },
    { name: 'node-1', icon: 'mdi-server', spec: '8 vCPU · 32 GB', at: { x: 256, y: 16 } },
    { name: 'node-2', icon: 'mdi-server', spec: '8 vCPU · 32 GB', at: { x: 256, y: 112 } },
    { name: 'shard-1', icon: 'mdi-database', spec: '120 GB · primary', at: { x: 16, y: 112 } },
  ])
</script>

<style scoped>
  .canvas {
    position: relative;
    height: 224px;
    border: thin dashed rgba(var(--v-border-color), var(--v-border-opacity));
    background-image: radial-gradient(circle, rgba(var(--v-theme-on-surface), .2) 1.5px, transparent 2px);
    background-size: 16px 16px;
    background-position: -8px -8px;
    background-repeat: repeat;
  }

  .node {
    position: absolute;
    top: 0;
    left: 0;
    width: 224px;
    height: 64px;
  }

  .spec {
    opacity: var(--v-medium-emphasis-opacity);
  }
</style>
