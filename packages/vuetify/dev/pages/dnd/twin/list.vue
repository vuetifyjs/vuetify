<template>
  <Shell title="twin: flat list">
    <template #intro>VList + vuedraggable, handle, two groups.</template>
    <div class="d-flex ga-4">
      <v-card v-for="(list, i) in lists" :key="i" class="flex-1-1" :title="`List ${i + 1}`">
        <v-list>
          <draggable v-model="lists[i]" group="tasks" handle=".handle" item-key="id">
            <template #item="{ element }">
              <v-list-item :title="element.title">
                <template #prepend>
                  <v-icon class="handle" icon="mdi-drag" style="cursor: grab" />
                </template>
              </v-list-item>
            </template>
          </draggable>
        </v-list>
      </v-card>
    </div>
    <pre class="mt-4 text-caption">{{ lists.map(l => l.map(t => t.id).join(', ')) }}</pre>
  </Shell>
</template>

<script setup>
  import { ref } from 'vue'
  import draggable from 'vuedraggable'
  import Shell from '../../../dnd/Shell.vue'
  import { tasks } from '../../../dnd/data'

  const all = tasks(10)
  const lists = ref([all.slice(0, 6), all.slice(6)])
</script>
