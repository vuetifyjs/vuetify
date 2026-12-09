<template>
  <Shell title="twin: nested with depth limit">
    <template #intro>Recursive vuedraggable lists. Depth limit has to be checked in <code>:move</code> by walking the DOM back to data.</template>
    <v-card>
      <NestedList v-model="items" :depth="1" :max-depth="3" />
    </v-card>
  </Shell>
</template>

<script setup>
  import { ref } from 'vue'
  import Shell from '../../../dnd/Shell.vue'
  import NestedList from '../../../dnd/TwinNestedList.vue'
  import { outline } from '../../../dnd/data'

  const items = ref(outline())
</script>
