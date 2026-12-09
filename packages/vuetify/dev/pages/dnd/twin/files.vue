<template>
  <Shell title="twin: file tree, multi-select">
    <template #intro>vuedraggable 4 doesn't support SortableJS's MultiDrag plugin, so dragging the selection means DOM-level SortableJS plus manual data sync. Here: selection works, drag moves one item. Dropping onto a folder isn't a SortableJS concept; folders only take drops between their children.</template>
    <v-card max-width="480">
      <FileList v-model="items" v-model:selected="selected" />
    </v-card>
    <pre class="mt-4 text-caption">selected: {{ selected }}</pre>
  </Shell>
</template>

<script setup>
  import { ref } from 'vue'
  import Shell from '../../../dnd/Shell.vue'
  import FileList from '../../../dnd/TwinFileList.vue'
  import { files } from '../../../dnd/data'

  const items = ref(files())
  const selected = ref([])
</script>
