<template>
  <div class="d-flex flex-column flex-sm-row ga-4">
    <div class="d-flex flex-wrap flex-sm-column ga-2">
      <v-chip
        v-for="(kind, key) in kinds"
        :key="key"
        :prepend-icon="kind.icon"
        :text="kind.label"
        tabindex="0"
        label
        v-drag="{ data: key, group: 'cluster' }"
      ></v-chip>
    </div>

    <div
      ref="board"
      class="board position-relative border border-dashed flex-1-1"
      style="height: 320px"
      v-drop="{ group: 'cluster', onDrop: add }"
    >
      <v-card
        v-for="node in nodes"
        :key="node.id"
        class="node position-absolute top-0 left-0"
        color="surface-variant"
        height="64"
        rounded="lg"
        tabindex="0"
        width="224"
        v-drag.parent="{ position: node.at, grid: 16, onEnd: s => node.at = { x: s.x, y: s.y } }"
        @keydown.backspace="remove(node)"
        @keydown.delete="remove(node)"
      >
        <div class="d-flex align-center ga-4 h-100 px-4">
          <v-icon :icon="kinds[node.kind].icon" size="28"></v-icon>
          <div class="min-w-0">
            <div class="text-title-medium text-truncate">{{ node.name }}</div>
            <div class="opacity-70 text-body-small text-truncate">{{ kinds[node.kind].spec }}</div>
          </div>
        </div>
        <v-btn
          :aria-label="`Remove ${node.name}`"
          class="remove position-absolute top-0 right-0 ma-1"
          density="compact"
          icon="mdi-close"
          size="small"
          variant="text"
          @click="remove(node)"
        ></v-btn>
      </v-card>
    </div>
  </div>
</template>

<script setup>
  import { ref, useTemplateRef } from 'vue'

  const kinds = {
    lb: { label: 'Load balancer', icon: 'mdi-call-split', spec: 'L7 · 2 replicas' },
    node: { label: 'k8s node', icon: 'mdi-server', spec: '8 vCPU · 32 GB' },
    shard: { label: 'pg shard', icon: 'mdi-database', spec: '120 GB · primary' },
  }
  const counts = { lb: 1, node: 1, shard: 0 }
  const board = useTemplateRef('board')
  let id = 0
  const nodes = ref([
    { id: id++, kind: 'lb', name: 'lb-1', at: { x: 16, y: 16 } },
    { id: id++, kind: 'node', name: 'node-1', at: { x: 48, y: 96 } },
  ])

  function add (payload, drop) {
    const snap = (value, max) => Math.min(Math.max(0, Math.round(value / 16) * 16), max)
    const kind = payload.data
    nodes.value.push({
      id: id++,
      kind,
      name: `${kind}-${++counts[kind]}`,
      at: {
        x: snap(drop.x, board.value.clientWidth - 224),
        y: snap(drop.y, board.value.clientHeight - 64),
      },
    })
  }

  function remove (node) {
    nodes.value = nodes.value.filter(item => item !== node)
  }
</script>

<style scoped>
  .board {
    background-image: radial-gradient(circle, rgba(var(--v-theme-on-surface), .2) 1.5px, transparent 2px);
    background-size: 16px 16px;
    background-position: -8px -8px;
    background-repeat: repeat;
  }

  .remove {
    opacity: 0;
    transition: opacity .15s;
  }

  .node:hover .remove,
  .node:focus-within .remove {
    opacity: 1;
  }

  @media (hover: none) {
    .remove {
      opacity: 1;
    }
  }
</style>
