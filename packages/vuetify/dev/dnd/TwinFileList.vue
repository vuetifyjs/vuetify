<template>
  <draggable v-model="model" group="files" item-key="id" tag="div" style="min-height: 8px">
    <template #item="{ element }">
      <div>
        <v-list-item
          :active="selected.includes(element.id)"
          :prepend-icon="element.children ? 'mdi-folder' : 'mdi-file-outline'"
          :title="element.title"
          density="compact"
          @click="toggle(element.id)"
        />
        <div v-if="element.children" class="pl-6">
          <TwinFileList v-model="element.children" v-model:selected="selected" />
        </div>
      </div>
    </template>
  </draggable>
</template>

<script setup>
  import draggable from 'vuedraggable'

  const model = defineModel({ type: Array })
  const selected = defineModel('selected', { type: Array })

  function toggle (id) {
    selected.value = selected.value.includes(id) ? selected.value.filter(v => v !== id) : [...selected.value, id]
  }
</script>
