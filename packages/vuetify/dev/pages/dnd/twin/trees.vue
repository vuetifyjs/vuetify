<template>
  <Shell title="twin: two trees">
    <template #intro>VTreeview can't host vuedraggable, so both trees are hand-built recursive lists. No expand/collapse, selection or keyboard navigation unless you write them.</template>
    <div class="d-flex ga-4">
      <v-card v-for="(tree, i) in trees" :key="i" class="flex-1-1" :title="`Tree ${i + 1}`">
        <NestedList v-model="trees[i]" :depth="1" :max-depth="4" />
      </v-card>
    </div>
  </Shell>
</template>

<script setup>
  import { ref } from 'vue'
  import Shell from '../../../dnd/Shell.vue'
  import NestedList from '../../../dnd/TwinNestedList.vue'
  import { files, outline } from '../../../dnd/data'

  const trees = ref([outline(), files().map(f => ({ ...f, children: f.children ?? [] }))])
</script>
